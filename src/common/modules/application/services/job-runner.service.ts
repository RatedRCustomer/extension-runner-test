import { Injectable } from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import { JobEntity, JobService } from '../../database';
import { JobPublisherService } from '../../rabbitmq';
import { ApplicationService } from './application.service';
import { IAccountPayload } from '@suppa/proto-definitions';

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
			// Schedule job on all Extension Runner instances
			await this.jobPublisherService.scheduleJob(jobEntity);
		}

		return jobEntity;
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

	async updateScheduledJob(jobEntity: JobEntity): Promise<void> {
		const { app } = jobEntity;

		const application = this.applicationService.getApplicationIdAndTenantId(
			app.id,
			app.tenantId,
		);

		await application!.updateJob(jobEntity, {
			tenant: {
				id: app.tenantId,
				schema: app.schema,
			},
		});
	}

	async cancelJob(jobEntity: JobEntity): Promise<void> {
		const { app } = jobEntity;

		const application = this.applicationService.getApplicationIdAndTenantId(
			app.id,
			app.tenantId,
		);

		await application!.cancelJob(jobEntity.id);
	}
}
