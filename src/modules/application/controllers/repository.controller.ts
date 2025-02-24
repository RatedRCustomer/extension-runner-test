import { Body, Controller, Delete, Headers, Param, Post } from '@nestjs/common';
import { IAccountPayload } from '@suppa/proto-definitions';
import { RegisterAppDto } from '../dto';
import { ApplicationService } from '../../../common';

@Controller('')
export class AppController {
	constructor(private readonly appRunnerService: ApplicationService) {}

	@Post('register')
	async registerApp(
		@Body() body: RegisterAppDto,
		@Headers('token-payload') tokenPayload: string,
	): Promise<void> {
		const account: IAccountPayload = JSON.parse(tokenPayload);
		const { name, repositoryUrl } = body;
		const { tenant } = account;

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

	@Post('reload/:name')
	async reloadApp(@Param('name') name: string): Promise<void> {
		await this.appRunnerService.reloadApplicationByName(name);
	}

	@Delete('remove/:name')
	async removeApp(@Param('name') name: string): Promise<void> {
		await this.appRunnerService.removeApplicationByName(name);
	}
}
