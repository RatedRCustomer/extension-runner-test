import {
	Body,
	Controller,
	Delete,
	Param,
	Post,
	Req,
	UnauthorizedException,
} from '@nestjs/common';
import { RegisterAppDto } from '../dto';
import { AppEntity, ApplicationService, AppService } from '../../../common';
import { FastifyRequest } from 'fastify';

@Controller('')
export class ApplicationController {
	constructor(
		private readonly appRunnerService: ApplicationService,
		private readonly appService: AppService,
	) {}

	@Post('register')
	async registerApp(
		@Body() body: RegisterAppDto,
		@Req() request: FastifyRequest,
	): Promise<void> {
		const { name, repositoryUrl } = body;
		const { tenant } = request;

		const appEntity = await this.appRunnerService.createAppEntity({
			name,
			repositoryUrl,
			tenantId: tenant.id,
			schema: tenant.schema,
		});

		const application =
			await this.appRunnerService.runApplication(appEntity);

		this.appRunnerService.registerApplication(application);
	}

	@Post('reload/:id')
	async reloadApp(
		@Param('id') appId: string,
		@Req() request: FastifyRequest,
	): Promise<void> {
		const appEntity = await this.validateTenantAndGetAppEntity(
			parseInt(appId),
			request.tenant.id,
		);

		await this.appRunnerService.reloadApplication(appEntity);
	}

	@Delete('remove/:name')
	async removeApp(
		@Param('id') appId: string,
		@Req() request: FastifyRequest,
	): Promise<void> {
		const appEntity = await this.validateTenantAndGetAppEntity(
			parseInt(appId),
			request.tenant.id,
		);

		await this.appRunnerService.removeApplication(appEntity);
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
