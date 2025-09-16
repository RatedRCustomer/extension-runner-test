import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { JobEntity, JobService } from '../../database';
import { JobExtended } from '../types/jobs.type';
import { REDIS_KEY } from '../../database/types';
import { AmqpJobsService } from '../../rabbitmq';
import { ApplicationService } from './application.service';
import { CacheService, RedisLockService } from '../../cache';
import { DeepPartial } from 'typeorm';
import schedule from 'node-schedule';

@Injectable()
export class JobRunnerService implements OnApplicationBootstrap {
	constructor(
		private readonly applicationService: ApplicationService,
		private readonly cacheService: CacheService,
		private readonly jobService: JobService,
		private readonly lock: RedisLockService,
		private readonly jobPublisherService: AmqpJobsService,
	) {}

	async onApplicationBootstrap(): Promise<void> {
		const jobs = await this.jobService.getAllActiveJobs();

		jobs.forEach((job) => this.scheduleJob(job));
	}

	async getJobs(tenantId: number): Promise<JobExtended[]> {
		const jobs = await this.jobService.getNotRemovedJobs(tenantId);

		return Promise.all(
			jobs.map(async (job) => {
				const lastStart = await this.cacheService.get<string>(
					`${REDIS_KEY.JOBS_LAST_START}_${this.getJobUniqName(job.id)}`,
				);

				return {
					...job,
					lastStart: lastStart ?? undefined,
				};
			}),
		);
	}

	async forceExecuteJob(jobId: number): Promise<void> {
		const job = await this.jobService.getJobByIdOrError(jobId);

		return this.runJob(job);
	}

	async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		const job = await this.jobService.createJob(entity);

		if (job.enabled) {
			// schedule job on all Extension Runner instances
			await this.jobPublisherService.scheduleJob(job);
		}

		return job;
	}

	async updateJob(entity: Partial<JobEntity>): Promise<JobEntity> {
		const result = await this.jobService.updateJob(entity);
		if (!result.updatedAt) return result;

		const updatedJob = await this.jobService.getJobByIdOrError(result.id);
		console.log('updatedJob:', updatedJob);

		// update job on all Extension Runner instances
		await this.jobPublisherService.updateJob(updatedJob);

		return result;
	}

	async removeJobById(jobId: number): Promise<void> {
		await this.jobService.removeJobById(jobId);

		// cancel job on all Extension Runner instances
		await this.jobPublisherService.cancelJob(jobId);
	}

	updateScheduledJob(job: JobEntity) {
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

	cancelJob(jobId: number): void {
		const uniqJobName = this.getJobUniqName(jobId);
		schedule.scheduledJobs[uniqJobName].cancel();
	}

	scheduleJob(job: JobEntity): void {
		const { app, id, interval, name } = job;
		const jobUniqName = this.getJobUniqName(id);

		schedule.scheduleJob(jobUniqName, interval, async () => {
			const application = this.applicationService.getApplicationById(
				app.tenantId,
				app.id,
			)!;

			const date = new Date();
			const duration = this.getLockTimeout(date.getTime(), jobUniqName);

			await this.lock.lock(jobUniqName, duration, async () => {
				Logger.log(`Run job: "${id}"`, JobRunnerService.name);

				try {
					await this.cacheService.set(
						`${REDIS_KEY.JOBS_LAST_START}_${this.getJobUniqName(job.id)}`,
						date.toISOString(),
					);

					await application.callJob(name, {
						sudo: true,
						entityName: 'not init',
						tokenPayload: {
							accountId: null!,
							tenant: {
								id: app.tenantId,
								schema: app.schema,
							},
						},
					});
				} catch (e) {
					Logger.error(
						`Error at Job "${name}: ${e.message}"`,
						e.stack,
					);
				}
			});
		});
	}

	private isJobScheduled(jobId: number): boolean {
		const uniqJobName = this.getJobUniqName(jobId);

		return !!schedule.scheduledJobs[uniqJobName];
	}

	private async runJob(job: JobEntity): Promise<void> {
		const date = new Date();
		const { app, name, id } = job;

		const application = this.applicationService.getApplicationById(
			app.tenantId,
			app.id,
		)!;

		Logger.log(`Run job: "${id}"`, JobRunnerService.name);

		try {
			await this.cacheService.set(
				`${REDIS_KEY.JOBS_LAST_START}_${this.getJobUniqName(job.id)}`,
				date.toISOString(),
			);

			await application.callJob(name, {
				sudo: true,
				entityName: 'not init',
				tokenPayload: {
					accountId: null!,
					tenant: {
						id: app.tenantId,
						schema: app.schema,
					},
				},
			});
		} catch (e) {
			Logger.error(`Error at Job "${name}: ${e.message}"`, e.stack);
		}
	}

	private rescheduleJob(jobId: number, interval: string): void {
		const rescheduledJob =
			schedule.scheduledJobs[this.getJobUniqName(jobId)];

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

	private getJobUniqName(jobId: number): string {
		return `job-${jobId}`;
	}
}
