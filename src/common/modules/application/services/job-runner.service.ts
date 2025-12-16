import {
	Injectable,
	Logger,
	OnApplicationBootstrap,
	OnModuleDestroy,
} from '@nestjs/common';
import { ApplicationService } from './application.service';
import {
	CacheService,
	LeaderElectionService,
	REDIS_KEY,
	RedisLockService,
} from '../../cache';
import schedule from 'node-schedule';
import { JobService, JobWithSchema } from '../../rabbitmq';

@Injectable()
export class JobRunnerService implements OnApplicationBootstrap, OnModuleDestroy {
	private readonly logger = new Logger(JobRunnerService.name);
	// Store job configurations for re-scheduling when becoming leader
	private readonly jobConfigs: Map<string, JobWithSchema> = new Map();
	private unsubscribeLeadership: (() => void) | null = null;

	constructor(
		private readonly applicationService: ApplicationService,
		private readonly cacheService: CacheService,
		private readonly lock: RedisLockService,
		private readonly jobService: JobService,
		private readonly leaderElection: LeaderElectionService,
	) {}

	async onApplicationBootstrap(): Promise<void> {
		const jobs = await this.jobService.getJobs();

		// Store job configurations
		jobs.forEach((job) => {
			const jobUniqName = this.getJobUniqName(job.id, job.owner.schema);
			this.jobConfigs.set(jobUniqName, job);
		});

		// Subscribe to leadership changes
		this.unsubscribeLeadership = this.leaderElection.onLeadershipChange(
			(isLeader) => this.handleLeadershipChange(isLeader),
		);
	}

	onModuleDestroy(): void {
		if (this.unsubscribeLeadership) {
			this.unsubscribeLeadership();
		}
		// Cancel all scheduled jobs on shutdown
		this.cancelAllScheduledJobs();
	}

	/**
	 * Handle leadership status change.
	 * When becoming leader: schedule all jobs.
	 * When losing leadership: cancel all local schedules.
	 */
	private handleLeadershipChange(isLeader: boolean): void {
		if (isLeader) {
			this.logger.log('Became LEADER - scheduling all jobs');
			this.scheduleAllJobs();
		} else {
			this.logger.log('Lost leadership - cancelling all scheduled jobs');
			this.cancelAllScheduledJobs();
		}
	}

	/**
	 * Schedule all stored jobs (called when becoming leader)
	 */
	private scheduleAllJobs(): void {
		this.jobConfigs.forEach((job) => {
			if (job.enabled && !this.isJobScheduled(job.id, job.owner.schema)) {
				this.scheduleJobInternal(job);
			}
		});
	}

	/**
	 * Cancel all scheduled jobs (called when losing leadership)
	 */
	private cancelAllScheduledJobs(): void {
		Object.keys(schedule.scheduledJobs).forEach((jobName) => {
			try {
				schedule.scheduledJobs[jobName]?.cancel();
				this.logger.debug(`Cancelled job: ${jobName}`);
			} catch (e) {
				this.logger.warn(`Failed to cancel job ${jobName}: ${e.message}`);
			}
		});
	}

	updateScheduledJob(job: JobWithSchema) {
		const {
			id,
			enabled,
			owner: { schema },
			interval,
		} = job;

		const jobUniqName = this.getJobUniqName(id, schema);

		// Always update our local config
		this.jobConfigs.set(jobUniqName, job);

		// Only manage schedules if we're the leader
		if (!this.leaderElection.getIsLeader()) {
			this.logger.debug(
				`Not leader, skipping schedule update for job: ${jobUniqName}`,
			);
			return;
		}

		const isJobAlreadyScheduled = this.isJobScheduled(id, schema);

		if (enabled) {
			if (isJobAlreadyScheduled) {
				this.rescheduleJob(id, schema, interval);
			} else {
				this.scheduleJobInternal(job);
			}
		} else if (isJobAlreadyScheduled) {
			this.stopJobInternal(id, schema);
		}
	}

	stopJob(id: number, schema: string): void {
		const jobUniqName = this.getJobUniqName(id, schema);

		// Remove from our config
		this.jobConfigs.delete(jobUniqName);

		// Only manage schedules if we're the leader
		if (!this.leaderElection.getIsLeader()) {
			this.logger.debug(
				`Not leader, skipping schedule stop for job: ${jobUniqName}`,
			);
			return;
		}

		this.stopJobInternal(id, schema);
	}

	private stopJobInternal(id: number, schema: string): void {
		const uniqJobName = this.getJobUniqName(id, schema);
		const job = schedule.scheduledJobs[uniqJobName];
		if (job) {
			job.cancel();
			this.logger.log(`Stopped job: ${uniqJobName}`);
		}
	}

	/**
	 * Public method called from RabbitMQ controller.
	 * Stores config and schedules if leader.
	 */
	scheduleJob(applicationJob: JobWithSchema): void {
		const jobUniqName = this.getJobUniqName(
			applicationJob.id,
			applicationJob.owner.schema,
		);

		// Always store config
		this.jobConfigs.set(jobUniqName, applicationJob);

		// Only schedule if we're the leader
		if (!this.leaderElection.getIsLeader()) {
			this.logger.debug(
				`Not leader, stored config but not scheduling job: ${jobUniqName}`,
			);
			return;
		}

		if (!this.isJobScheduled(applicationJob.id, applicationJob.owner.schema)) {
			this.scheduleJobInternal(applicationJob);
		}
	}

	/**
	 * Internal method that actually schedules the job with node-schedule.
	 * Only called when this pod is the leader.
	 */
	private scheduleJobInternal(applicationJob: JobWithSchema): void {
		const { owner, id, interval, name } = applicationJob;
		const jobUniqName = this.getJobUniqName(id, owner.schema);

		this.logger.log(`Scheduling job: ${jobUniqName} with interval: ${interval}`);

		schedule.scheduleJob(jobUniqName, interval, async () => {
			// Double-check we're still the leader before executing
			if (!this.leaderElection.getIsLeader()) {
				this.logger.debug(
					`No longer leader, skipping job execution: ${jobUniqName}`,
				);
				return;
			}

			const application = this.applicationService.getApplicationByIdOrError(
				owner.id,
				owner.schema,
			);

			const date = new Date();
			const duration = this.getLockTimeout(date.getTime(), jobUniqName);

			// Use distributed lock to ensure only one pod executes
			// (extra safety in case of leadership race conditions)
			await this.lock.lock(jobUniqName, duration, async () => {
				this.logger.log(`Executing job: "${id}" (${name})`);

				try {
					await this.cacheService.set(
						`${REDIS_KEY.JOBS_LAST_START}_${jobUniqName}`,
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
					this.logger.error(`Error in job "${name}": ${e.message}`, e.stack);
				}
			});
		});
	}

	/**
	 * Run a job immediately (triggered via RabbitMQ JobRun message).
	 * This can be executed by any pod - used for on-demand job execution.
	 */
	async runJob(job: JobWithSchema): Promise<void> {
		const date = new Date();
		const { owner, name, id } = job;
		const jobUniqName = this.getJobUniqName(id, owner.schema);

		const application = this.applicationService.getApplicationByIdOrError(
			owner.id,
			owner.schema,
		);

		this.logger.log(`Running on-demand job: "${id}" (${name})`);

		try {
			await this.cacheService.set(
				`${REDIS_KEY.JOBS_LAST_START}_${jobUniqName}`,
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
			this.logger.error(`Error in job "${name}": ${e.message}`, e.stack);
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
		const uniqJobName = this.getJobUniqName(jobId, schema);
		const rescheduledJob = schedule.scheduledJobs[uniqJobName];

		if (rescheduledJob) {
			schedule.rescheduleJob(rescheduledJob, interval);
			this.logger.log(`Rescheduled job: ${uniqJobName} to interval: ${interval}`);
		} else {
			this.logger.warn(`Cannot reschedule - job not found: ${uniqJobName}`);
		}
	}

	private getLockTimeout(
		startTime: number,
		scheduledJobName: string,
	): number {
		const scheduledJob = schedule.scheduledJobs[scheduledJobName];
		if (!scheduledJob) {
			// Default to 5 minutes if job not found
			return 300_000;
		}

		const jobInvocation = scheduledJob.nextInvocation();
		if (!jobInvocation) {
			// Default to 5 minutes if no next invocation
			return 300_000;
		}

		return jobInvocation.getTime() - startTime;
	}

	private getJobUniqName(jobId: number, schema: string): string {
		return `job-${schema}-${jobId}`;
	}
}
