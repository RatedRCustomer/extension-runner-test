import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ApplicationService } from './application.service';
import { CacheService, REDIS_KEY, RedisLockService } from '../../cache';
import schedule from 'node-schedule';
import { JobService, JobWithSchema } from '../../rabbitmq';

@Injectable()
export class JobRunnerService implements OnApplicationBootstrap {
	constructor(
		private readonly applicationService: ApplicationService,
		private readonly cacheService: CacheService,
		private readonly lock: RedisLockService,
		private readonly jobService: JobService,
	) {}

	async onApplicationBootstrap(): Promise<void> {
		const jobs = await this.jobService.getJobs();

		jobs.forEach((job) => this.scheduleJob(job));
	}

	updateScheduledJob(job: JobWithSchema) {
		const {
			id,
			enabled,
			owner: { schema },
			interval,
		} = job;

		const isJobAlreadyScheduled = this.isJobScheduled(id, schema);

		if (enabled) {
			if (isJobAlreadyScheduled) {
				this.rescheduleJob(id, schema, interval);
			} else {
				this.scheduleJob(job);
			}
		} else if (isJobAlreadyScheduled) {
			this.stopJob(id, schema);
		}
	}

	stopJob(id: number, schema: string): void {
		const uniqJobName = this.getJobUniqName(id, schema);

		schedule.scheduledJobs[uniqJobName].cancel();
	}

	scheduleJob(applicationJob: JobWithSchema): void {
		const { owner, id, interval, name } = applicationJob;
		const jobUniqName = this.getJobUniqName(id, owner.schema);

		schedule.scheduleJob(jobUniqName, interval, async () => {
			const application =
				this.applicationService.getApplicationByIdOrError(
					owner.id,
					owner.schema,
				);

			const date = new Date();
			const duration = this.getLockTimeout(date.getTime(), jobUniqName);

			await this.lock.lock(jobUniqName, duration, async () => {
				Logger.log(`Run job: "${id}"`, JobRunnerService.name);

				try {
					await this.cacheService.set(
						`${REDIS_KEY.JOBS_LAST_START}_${this.getJobUniqName(id, owner.schema)}`,
						date.toISOString(),
					);

					await application.callJob(name, {
						sudo: true,
						entityName: 'not init',
						tokenPayload: {
							tenant: {
								schema: owner.schema,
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

	async runJob(job: JobWithSchema): Promise<void> {
		const date = new Date();
		const { owner, name, id } = job;

		const application = this.applicationService.getApplicationByIdOrError(
			owner.id,
			owner.schema,
		);

		Logger.log(`Run job: "${id}"`, JobRunnerService.name);

		try {
			await this.cacheService.set(
				`${REDIS_KEY.JOBS_LAST_START}_${this.getJobUniqName(id, owner.schema)}`,
				date.toISOString(),
			);

			await application.callJob(name, {
				sudo: true,
				entityName: 'not init',
				tokenPayload: {
					tenant: {
						schema: owner.schema,
					},
				},
			});
		} catch (e) {
			Logger.error(`Error at Job "${name}: ${e.message}"`, e.stack);
		}
	}

	private isJobScheduled(jobId: number, schema: string): boolean {
		const uniqJobName = this.getJobUniqName(jobId, schema);

		return !!schedule.scheduledJobs[uniqJobName];
	}

	private rescheduleJob(
		jobId: number,
		schema: string,
		interval: string,
	): void {
		const rescheduledJob =
			schedule.scheduledJobs[this.getJobUniqName(jobId, schema)];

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

	private getJobUniqName(jobId: number, schema: string): string {
		return `job-${schema}-${jobId}`;
	}
}
