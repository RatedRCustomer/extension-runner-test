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
import {
	AmqpConnection,
	QueueOptions,
	RabbitPayload,
	RabbitSubscribe,
} from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum } from '../../../configs/types';

const queueOptions: QueueOptions = {
	durable: true,
	messageTtl: 20_000,
};

const httpPort = process.env.HTTP_SERVER_PORT;

@Injectable()
export class JobRunnerService implements OnApplicationBootstrap {
	constructor(
		private readonly appRunnerService: AppRunnerService,
		private readonly redisService: RedisService,
		private readonly jobService: JobService,
		private readonly lock: RedisLockService,
		private readonly amqpConnection: AmqpConnection,
	) {}

	public async onApplicationBootstrap(): Promise<void> {
		const jobs = await this.jobService.getAllActiveJobs();

		jobs.forEach((job) => this.scheduleJob(job));
	}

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
			// update job state on all Extension Runner instances
			await this.amqpConnection.publish(ExchangeEnum.JobUpdate, '', {
				isJobAlreadyScheduled: false,
				updatedJob: job,
			});
		}

		return job;
	}

	public async updateJob(entity: Partial<JobEntity>): Promise<JobEntity> {
		const result = await this.jobService.updateJob(entity);

		if (!result.updatedAt) return result;

		const uniqJobName = getJobUniqName(result.id);
		const isJobAlreadyScheduled = this.isJobScheduled(uniqJobName);
		const updatedJob = await this.jobService.getJobByIdOrError(result.id);

		// update job state on all Extension Runner instances
		await this.amqpConnection.publish(ExchangeEnum.JobUpdate, '', {
			isJobAlreadyScheduled,
			updatedJob,
		});

		return result;
	}

	public async removeJobById(jobId: number): Promise<void> {
		await this.jobService.removeJobById(jobId);
		const uniqJobName = getJobUniqName(jobId);

		if (this.isJobScheduled(uniqJobName)) {
			// update job state on all Extension Runner instances
			await this.amqpConnection.publish(ExchangeEnum.JobUpdate, '', {
				isJobAlreadyScheduled: true,
				updatedJob: {
					id: jobId,
					enabled: false,
				},
			});
		}
	}

	private isJobScheduled(jobName: string): boolean {
		return !!schedule.scheduledJobs[jobName];
	}

	private runJob(job: JobEntity): void {
		const date = new Date();
		const { app, name, id } = job;

		Logger.log(`Run job: "${id}"`, JobRunnerService.name);

		const vm = this.appRunnerService.getVMByTenantIdAndNameOrError(
			app.tenantId,
			app.name,
		);

		this.redisService.hSet(
			REDIS_KEY.JOBS_LAST_START,
			getJobUniqName(id),
			date.toISOString(),
		);

		const hook = vm.getJobHook(name);
		const manager = new QueryManager(this.appRunnerService.grpcClient, {
			schema: app.schema,
		});

		void hook({ manager });
	}

	private scheduleJob(job: JobEntity): void {
		const { app, id, interval, name } = job;
		const jobUniqName = getJobUniqName(id);

		const vm = this.appRunnerService.getVMByTenantIdAndNameOrError(
			app.tenantId,
			app.name,
		);
		const manager = new QueryManager(this.appRunnerService.grpcClient, {
			schema: app.schema,
		});

		schedule.scheduleJob(jobUniqName, interval, async () => {
			const date = new Date();
			const duration = this.getLockTimeout(date.getTime(), jobUniqName);

			await this.lock.lock(jobUniqName, duration, () => {
				Logger.log(`Run job: "${id}"`, JobRunnerService.name);

				this.redisService.hSet(
					REDIS_KEY.JOBS_LAST_START,
					jobUniqName,
					date.toISOString(),
				);

				const hook = vm.getJobHook(name);

				void hook({ manager });
			});
		});
	}

	private rescheduleJob(job: JobEntity): void {
		const rescheduledJob = schedule.scheduledJobs[getJobUniqName(job.id)];

		schedule.rescheduleJob(rescheduledJob, job.interval);
	}

	private cancelJob(scheduledJobName: string): void {
		schedule.scheduledJobs[scheduledJobName].cancel();
	}

	private getLockTimeout(
		startTime: number,
		scheduledJobName: string,
	): number {
		const jobInvocation =
			schedule.scheduledJobs[scheduledJobName].nextInvocation();

		return jobInvocation.getTime() - startTime;
	}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.JobUpdate,
		routingKey: '#',
		queue: `${ExchangeEnum.JobUpdate}-request-${httpPort}`,
	})
	private async updateJobState(
		@RabbitPayload()
		message: {
			isJobAlreadyScheduled: boolean;
			updatedJob: JobEntity;
		},
	) {
		const { isJobAlreadyScheduled, updatedJob } = message;
		const uniqJobName = getJobUniqName(updatedJob.id);

		if (updatedJob.enabled) {
			if (isJobAlreadyScheduled) {
				this.rescheduleJob(updatedJob);
			} else {
				this.scheduleJob(updatedJob);
			}
		} else if (isJobAlreadyScheduled) {
			this.cancelJob(uniqJobName);
		}
	}
}

function getJobUniqName(jobId: number): string {
	return `job-${jobId}`;
}
