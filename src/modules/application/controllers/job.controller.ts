import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Post,
	Req,
	UnauthorizedException,
} from '@nestjs/common';
import { RegisterJobDto, UpdateJobDto } from '../dto';
import {
	JobEntity,
	JobRunnerService,
	JobService,
	JobPublisherService,
	AppEntity,
	AppService,
} from '../../../common';
import { FastifyRequest } from 'fastify';

@Controller('jobs')
export class JobController {
	constructor(
		private readonly jobService: JobService,
		private readonly appService: AppService,
		private readonly jobRunnerService: JobRunnerService,
		private readonly jobPublisherService: JobPublisherService,
	) {}

	@Get('')
	async getTenantJobs(@Req() request: FastifyRequest): Promise<JobEntity[]> {
		return this.jobService.getJobsByTenantId(request.tenant.id);
	}

	@Post('force-execute/:id')
	async forceExecuteJob(
		@Param('id') id: string,
		@Req() request: FastifyRequest,
	): Promise<void> {
		const jobId = parseInt(id);
		const tenantId = request.tenant.id;

		const jobEntity = await this.validateTenantAndGetJobEntity(
			jobId,
			tenantId,
		);

		await this.jobRunnerService.forceExecuteJob(jobEntity);
	}

	@Post('register/')
	async registerJob(
		@Body() body: RegisterJobDto,
		@Req() request: FastifyRequest,
	): Promise<{ id: number }> {
		const { name, interval, enabled, appId } = body;
		const tenantId = request.tenant.id;

		const appEntity = await this.validateTenantAndGetAppEntity(
			appId,
			tenantId,
		);

		return this.jobRunnerService.registerJob({
			name,
			interval,
			enabled,
			app: appEntity,
		});
	}

	@Post('update/:id')
	async updateJob(
		@Param('id') id: string,
		@Body() body: UpdateJobDto,
		@Req() request: FastifyRequest,
	): Promise<{ id: number }> {
		const { name, interval, enabled } = body;
		const jobId = parseInt(id);
		const tenantId = request.tenant.id;

		const jobEntity = await this.validateTenantAndGetJobEntity(
			jobId,
			tenantId,
		);

		const updatedJobEntity = await this.jobService.updateJob({
			id: jobEntity.id,
			name,
			interval,
			enabled,
		});

		if (updatedJobEntity.updatedAt) {
			await this.jobPublisherService.updateJob(updatedJobEntity);
		}

		return updatedJobEntity;
	}

	@Delete('remove/:id')
	async removeJob(
		@Param('id') id: string,
		@Req() request: FastifyRequest,
	): Promise<void> {
		const jobId = parseInt(id);
		const tenantId = request.tenant.id;

		const jobEntity = await this.validateTenantAndGetJobEntity(
			jobId,
			tenantId,
		);

		await this.jobPublisherService.cancelJob(jobEntity);
		await this.jobService.removeJobById(jobEntity.id);
	}

	async validateTenantAndGetJobEntity(
		appId: number,
		tenantId: number,
	): Promise<JobEntity | never> {
		const jobEntity = await this.jobService.getJobByIdOrError(appId);

		if (jobEntity.app.tenantId !== tenantId)
			throw new UnauthorizedException(
				"Tenant doesn't have access to this application.",
			);

		return jobEntity;
	}

	private async validateTenantAndGetAppEntity(
		appId: number,
		tenantId: number,
	): Promise<AppEntity | never> {
		const appEntity = await this.appService.getAppByIdOrError(appId);

		if (appEntity.tenantId !== tenantId)
			throw new UnauthorizedException(
				"Tenant doesn't have access to this application.",
			);

		return appEntity;
	}
}
