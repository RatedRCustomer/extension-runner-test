import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import {
	JobEntity,
	JobService,
	RedisLockService,
	RedisService,
} from '../../database';
import { QueryManager } from '@suppa/sdk';
import schedule from 'node-schedule';
import { JobExtended } from '../types/jobs.type';
import { REDIS_KEY } from '../../database/types';
import { JobPublisherService } from '../../rabbitmq';
import { ApplicationService } from './application.service';

@Injectable()
export class JobRunnerService {
	constructor(
		private readonly applicationService: ApplicationService,
		private readonly redisService: RedisService,
		private readonly jobService: JobService,
		private readonly lock: RedisLockService,
		private readonly jobPublisherService: JobPublisherService,
	) {}

	// public async onApplicationBootstrap(): Promise<void> {
	// 	const jobs = await this.jobService.getAllActiveJobs();
	//
	// 	jobs.forEach((job) => this.scheduleJob(job));
	// }

	public async getJobs(): Promise<JobExtended[]> {
		const jobs = await this.jobService.getNotRemovedJobs();

		return Promise.all(
			jobs.map(async (job) => {
				const lastStart = await this.redisService.hGet(
					REDIS_KEY.JOBS_LAST_START,
					getJobUniqName(job.id),
				);

				return {
					...job,
					lastStart: lastStart ?? undefined,
				};
			}),
		);
	}

	public async forceExecuteJob(jobId: number): Promise<void> {
		const job = await this.jobService.getJobByIdOrError(jobId);

		this.runJob(job);
	}

	public async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		const job = await this.jobService.createJob(entity);

		if (job.enabled) {
			// schedule job on all Extension Runner instances
			await this.jobPublisherService.scheduleJob(job);
		}

		return job;
	}

	public async updateJob(entity: Partial<JobEntity>): Promise<JobEntity> {
		const result = await this.jobService.updateJob(entity);

		if (!result.updatedAt) return result;

		const updatedJob = await this.jobService.getJobByIdOrError(result.id);

		// update job on all Extension Runner instances
		await this.jobPublisherService.updateJob(updatedJob);

		return result;
	}

	public async removeJobById(jobId: number): Promise<void> {
		await this.jobService.removeJobById(jobId);

		// cancel job on all Extension Runner instances
		await this.jobPublisherService.cancelJob(jobId);
	}

	public updateScheduledJob(
		job: Pick<JobEntity, 'app' | 'id' | 'interval' | 'name' | 'enabled'>,
	) {
		const isJobAlreadyScheduled = this.isJobScheduled(job.id);

		if (job.enabled) {
			if (isJobAlreadyScheduled) {
				this.rescheduleJob(job.id, job.interval);
			} else {
				this.scheduleJob(job);
			}
		} else if (isJobAlreadyScheduled) {
			this.cancelJob(job.id);
		}
	}

	public cancelJob(jobId: number): void {
		const uniqJobName = getJobUniqName(jobId);
		schedule.scheduledJobs[uniqJobName].cancel();
	}

	public scheduleJob(
		job: Pick<JobEntity, 'app' | 'id' | 'interval' | 'name'>,
	): void {
		const { app, id, interval, name } = job;
		const jobUniqName = getJobUniqName(id);

		// const vm = this.appRunnerService.getVMByTenantIdAndNameOrError(
		// 	app.tenantId,
		// 	app.name,
		// );
		// const manager = new QueryManager(this.appRunnerService.grpcClient, {
		// 	schema: app.schema,
		// });

		// schedule.scheduleJob(jobUniqName, interval, async () => {
		// 	const date = new Date();
		// 	const duration = this.getLockTimeout(date.getTime(), jobUniqName);
		//
		// 	await this.lock.lock(jobUniqName, duration, () => {
		// 		Logger.log(`Run job: "${id}"`, JobRunnerService.name);
		//
		// 		this.redisService.hSet(
		// 			REDIS_KEY.JOBS_LAST_START,
		// 			jobUniqName,
		// 			date.toISOString(),
		// 		);
		//
		// 		const hook = vm.getJobHook(name);
		//
		// 		void hook({ manager });
		// 	});
		// });
	}

	private isJobScheduled(jobId: number): boolean {
		const uniqJobName = getJobUniqName(jobId);
		return !!schedule.scheduledJobs[uniqJobName];
	}

	private runJob(job: JobEntity): void {
		const date = new Date();
		const { app, name, id } = job;

		Logger.log(`Run job: "${id}"`, JobRunnerService.name);

		// const vm = this.appRunnerService.getVMByTenantIdAndNameOrError(
		// 	app.tenantId,
		// 	app.name,
		// );

		// this.redisService.hSet(
		// 	REDIS_KEY.JOBS_LAST_START,
		// 	getJobUniqName(id),
		// 	date.toISOString(),
		// );
		//
		// const hook = vm.getJobHook(name);
		// const manager = new QueryManager(this.appRunnerService.grpcClient, {
		// 	schema: app.schema,
		// });

		// void hook({ manager });
	}

	private rescheduleJob(jobId: number, interval: string): void {
		const rescheduledJob = schedule.scheduledJobs[getJobUniqName(jobId)];

		schedule.rescheduleJob(rescheduledJob, interval);
	}

	private getLockTimeout(
		startTime: number,
		scheduledJobName: string,
	): number {
		const jobInvocation =
			schedule.scheduledJobs[scheduledJobName].nextInvocation();

		return jobInvocation.getTime() - startTime;
	}
}

function getJobUniqName(jobId: number): string {
	return `job-${jobId}`;
}
