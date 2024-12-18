import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import {
	JobEntity,
	JobService,
	RedisLockService,
	RedisService,
} from '../../database';
import { AppRunnerService } from './app-runner.service';
import { QueryManager } from '@suppa/sdk';
import schedule from 'node-schedule';
import { JobExtended } from '../types/jobs.type';
import { REDIS_KEY } from '../../database/types';

@Injectable()
export class JobRunnerService implements OnApplicationBootstrap {
	constructor(
		private readonly appRunnerService: AppRunnerService,
		private readonly redisService: RedisService,
		private readonly jobService: JobService,
		private readonly lock: RedisLockService,
	) {}

	public async onApplicationBootstrap(): Promise<void> {
		const jobs = await this.jobService.getAllActiveJobs();

		jobs.forEach((job) => {
			this.scheduleJob(job);
		});
	}

	public async getJobs(): Promise<JobExtended[]> {
		const jobs = await this.jobService.getNotDeletedJobs();

		return Promise.all(
			jobs.map(async (job) => {
				const lastStart = await this.redisService.hGet(
					REDIS_KEY.JOBS_LAST_START,
					job.name,
				);

				return {
					...job,
					lastStart: lastStart ?? undefined,
				};
			}),
		);
	}

	public async forceExecuteJob(jobName: string): Promise<void> {
		const job = await this.jobService.getJobByNameOrError(jobName);

		this.runJob(job);
	}

	public async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		const job = await this.jobService.createJob(entity);

		this.scheduleJob(job);

		return job;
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
		const { app, name } = job;

		const vm = this.appRunnerService.getVMByTenantIdAndNameOrError(
			app.tenantId,
			app.name,
		);

		const hook = vm.getJobHook(name);
		const manager = new QueryManager(this.appRunnerService.grpcClient, {
			schema: app.schema,
		});

		void hook({ manager });
	}

	private scheduleJob(job: JobEntity): void {
		const { app, name, interval } = job;

		const vm = this.appRunnerService.getVMByTenantIdAndNameOrError(
			app.tenantId,
			app.name,
		);
		const manager = new QueryManager(this.appRunnerService.grpcClient, {
			schema: app.schema,
		});

		schedule.scheduleJob(name, interval, async () => {
			const date = new Date();
			const duration = this.getLockTimeout(date.getTime(), name);

			await this.lock.lock(name, duration, () => {
				Logger.log(`Run job: "${name}"`, JobRunnerService.name);

				this.redisService.hSet(
					REDIS_KEY.JOBS_LAST_START,
					name,
					date.toISOString(),
				);

				const hook = vm.getJobHook(name);

				void hook({ manager });
			});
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
		const jobInvocation = schedule.scheduledJobs[jobName].nextInvocation();

		return jobInvocation.getTime() - startTime;
	}
}
