import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import { JobEntity, JobService } from '../../database';
import { AppRunnerService } from './app-runner.service';
import { GrpcUtil, Manager } from '@suppa/sdk';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';
import { entityBuilderDefinition } from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../../configs';
import schedule from 'node-schedule';
import Client from 'ioredis';
import Redlock from 'redlock';
import { JobExtended } from '../types/jobs.type';
import { REDIS_KEY } from '../utils/redis-keys';

@Injectable()
export class JobRunnerService implements OnApplicationBootstrap {
	private readonly grpcClient: GrpcUtil;
	private readonly redlock: Redlock;
	private readonly redisClient: Client;

	constructor(
		private readonly jobService: JobService,
		private readonly appRunnerService: AppRunnerService,
	) {
		const gRPC = loadPackageDefinition(entityBuilderDefinition)
			.entity_data as any;
		const client = new gRPC.EntityDataService(
			entityBuilderConfig.url,
			credentials.createInsecure(),
		);

		this.grpcClient = new GrpcUtil({ client });

		this.redisClient = new Client();

		this.redlock = new Redlock([
			this.redisClient as unknown as Redlock.CompatibleRedisClient,
		]);
	}

	public async onApplicationBootstrap(): Promise<void> {
		this.jobService.getAllActiveJobs().then((jobs) => {
			jobs.forEach((job) => {
				this.scheduleJob(job);
			});
		});
	}

	public async getJobs(): Promise<JobExtended[]> {
		return this.jobService.getNotDeletedJobs().then((jobs) =>
			Promise.all(
				jobs.map(async (job) => {
					const lastStart = await this.redisClient.hget(
						REDIS_KEY.JOBS_LAST_START,
						job.name,
					);
					return {
						...job,
						lastStart: lastStart ?? undefined,
					};
				}),
			),
		);
	}

	public async forceExecuteJob(jobName: string): Promise<void> {
		const job = await this.jobService.getJobByName(jobName);
		if (job) this.runJob(job);
	}

	public async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		const createdJob = await this.jobService.createJob(entity);
		this.scheduleJob(createdJob);
		return createdJob;
	}

	public async updateJob(entity: Partial<JobEntity>): Promise<JobEntity> {
		const result = await this.jobService.updateJob(entity);

		if (!result.updatedAt) return result;

		if (result.enabled) {
			if (this.isJobScheduled(result.name)) {
				this.rescheduleJob(result);
			} else {
				this.scheduleJob(result);
			}
		} else {
			this.cancelJob(result.name);
		}

		return result;
	}

	public async removeJobByName(name: string): Promise<void> {
		await this.jobService.removeJobByName(name);
		if (this.isJobScheduled(name)) {
			this.cancelJob(name);
		}
	}

	private isJobScheduled(jobName: string): boolean {
		return !!schedule.scheduledJobs[jobName];
	}

	private runJob(job: JobEntity): void {
		const { app } = job;
		const manager = new Manager(this.grpcClient, {
			schema: app.schema,
		});

		const vm = this.appRunnerService.getVMByTenantIdAndAppName(
			app.tenantId,
			app.name,
		);

		vm?.runJobHooks(job.name, manager);
	}

	private async scheduleJob(job: JobEntity): Promise<void> {
		const { app } = job;
		const manager = new Manager(this.grpcClient, {
			schema: app.schema,
		});

		const vm = this.appRunnerService.getVMByTenantIdAndAppName(
			app.tenantId,
			app.name,
		);

		schedule.scheduleJob(job.name, job.interval, async () => {
			const date = new Date();
			const duration = this.getLockTimeout(date.getTime(), job.name);
			try {
				await this.redlock.acquire([job.name], duration);
				Logger.log(`Run job ${job.name}`);
				this.redisClient.hset(
					REDIS_KEY.JOBS_LAST_START,
					job.name,
					date.toISOString(),
				);
				vm?.runJobHooks(job.name, manager);
			} catch (error) {
				if (error instanceof Redlock.LockError) {
					Logger.log(`RedisLock ${job.name} is locked`);
				} else {
					throw error;
				}
			}
		});
	}

	private rescheduleJob(job: JobEntity): void {
		const rescheduledJob = schedule.scheduledJobs[job.name];
		schedule.rescheduleJob(rescheduledJob, job.interval);
	}

	private cancelJob(jobName: string): void {
		schedule.scheduledJobs[jobName].cancel();
	}

	private getLockTimeout(startTime: number, jobName: string): number {
		return (
			schedule.scheduledJobs[jobName].nextInvocation().getTime() -
			startTime
		);
	}
}
