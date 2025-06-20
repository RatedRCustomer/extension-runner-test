import {
	Body,
	Controller,
	Delete,
	ForbiddenException,
	Headers,
	Param,
	Post,
} from '@nestjs/common';
import { IAccountPayload } from '@suppa/proto-definitions';
import { RegisterAppDto, ReloadAppDto } from '../dto';
import { ApplicationService, AmqpApplicationsService } from '../../../common';

@Controller('')
export class AppController {
	constructor(
		private readonly appRunnerService: ApplicationService,
		private readonly appPermissionsService: AmqpApplicationsService,
	) {}

	@Post('register')
	async registerApp(
		@Body() body: RegisterAppDto,
		@Headers('token-payload') tokenPayload: string,
	): Promise<void> {
		const account: IAccountPayload = JSON.parse(tokenPayload);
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
		@Headers('token-payload') tokenPayload: string,
	): Promise<void> {
		const account: IAccountPayload = JSON.parse(tokenPayload);

		const { reload } =
			await this.appPermissionsService.getUserAppPermissions(account);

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
		@Headers('token-payload') tokenPayload: string,
	): Promise<void> {
		const account: IAccountPayload = JSON.parse(tokenPayload);

		const { remove } =
			await this.appPermissionsService.getUserAppPermissions(account);

		if (!remove)
			throw new ForbiddenException(
				'User does not have permission to reload app',
			);

		await this.appRunnerService.removeApplicationByName(name);
	}
}
