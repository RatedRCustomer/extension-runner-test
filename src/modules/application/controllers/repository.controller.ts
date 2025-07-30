import {
	Body,
	Controller,
	Delete,
	ForbiddenException,
	Param,
	Post,
	Request,
} from '@nestjs/common';
import { RegisterAppDto, ReloadAppDto } from '../dto';
import { ApplicationService, AmqpApplicationsService } from '../../../common';
import { FastifyRequest } from 'fastify';

@Controller('')
export class AppController {
	constructor(
		private readonly appRunnerService: ApplicationService,
		private readonly appPermissionsService: AmqpApplicationsService,
	) {}

	@Post('register')
	async registerApp(
		@Body() body: RegisterAppDto,
		@Request() request: FastifyRequest,
	): Promise<void> {
		const account = request.tokenPayload;
		const { name, repositoryUrl, branch } = body;
		const { tenant } = account;

		const { create } =
			await this.appPermissionsService.getUserAppPermissions(account);

		if (!create)
			throw new ForbiddenException(
				'User does not have permission to register app',
			);

		const appEntity = await this.appRunnerService.createAppEntity({
			name,
			repositoryUrl,
			branch,
			tenantId: tenant.id,
			schema: tenant.schema,
		});

		const application =
			await this.appRunnerService.runApplication(appEntity);

		this.appRunnerService.registerApplication(application);
	}

	@Post('reload/:name')
	async reloadApp(
		@Param('name') name: string,
		@Body() body: ReloadAppDto,
		@Request() request: FastifyRequest,
	): Promise<void> {
		const { reload } =
			await this.appPermissionsService.getUserAppPermissions(
				request.tokenPayload,
			);

		if (!reload)
			throw new ForbiddenException(
				'User does not have permission to reload app',
			);

		const { branch } = body;

		if (branch) await this.appRunnerService.updateAppBranch(name, branch);

		await this.appRunnerService.reloadApplicationByName(name);
	}

	@Delete('remove/:name')
	async removeApp(
		@Param('name') name: string,
		@Request() request: FastifyRequest,
	): Promise<void> {
		const { remove } =
			await this.appPermissionsService.getUserAppPermissions(
				request.tokenPayload,
			);

		if (!remove)
			throw new ForbiddenException(
				'User does not have permission to reload app',
			);

		await this.appRunnerService.removeApplicationByName(name);
	}
}
