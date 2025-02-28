import { Injectable, Logger } from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import { JobEntity, JobService, RedisService } from '../../database';
import { JobPublisherService } from '../../rabbitmq';
import { ApplicationService } from './application.service';

@Injectable()
export class JobRunnerService {
	constructor(
		private readonly applicationService: ApplicationService,
		private readonly jobPublisherService: JobPublisherService,
		private readonly jobService: JobService,
	) {}

	public async forceExecuteJob(jobEntity: JobEntity): Promise<void> {}

	public async registerJob(
		entity: DeepPartial<JobEntity>,
	): Promise<JobEntity> {
		const jobEntity = await this.jobService.createJob(entity);

		if (jobEntity.enabled) {
			// schedule job on all Extension Runner instances
			await this.jobPublisherService.scheduleJob(jobEntity);
		}

		return jobEntity;
	}

	async updateScheduledJob(jobEntity: JobEntity): Promise<void> {
		const isJobAlreadyScheduled = this.isJobScheduled(jobEntity.id);

		if (jobEntity.enabled) {
			if (isJobAlreadyScheduled) {
				this.rescheduleJob(jobEntity.id, jobEntity.interval);
			} else {
				await this.scheduleJob(jobEntity);
			}
		} else if (isJobAlreadyScheduled) {
			await this.cancelJob(jobEntity);
		}
	}

	async cancelJob(jobEntity: JobEntity): Promise<void> {
		const { app } = jobEntity;

		const application = this.applicationService.getApplicationIdAndTenantId(
			app.id,
			app.tenantId,
		);

		await application!.cancelJob(jobEntity.id, {
			tenant: {
				id: app.tenantId,
				schema: app.schema,
			},
		});
	}

	async scheduleJob(jobEntity: JobEntity): Promise<void> {
		const { app } = jobEntity;

		const application = this.applicationService.getApplicationIdAndTenantId(
			app.id,
			app.tenantId,
		);

		await application!.scheduleJob(jobEntity, {
			tenant: {
				id: app.tenantId,
				schema: app.schema,
			},
		});
	}

	private rescheduleJob(jobId: number, interval: string): void {}
}
