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

		// const app = await this.appRunnerService.createApp({
		// 	name,
		// 	repositoryUrl,
		// 	tenantId: tenant.id,
		// 	schema: tenant.schema,
		// });
		//
		// const vm = await this.appRunnerService.runApp(app);
		//
		// this.appRunnerService.registerApp(app, vm);
	}

	@Post('reload/:name')
	async reloadApp(@Param('name') name: string): Promise<void> {
		// await this.appRunnerService.reloadApp(name);
	}

	@Delete('remove/:name')
	async removeApp(@Param('name') name: string): Promise<void> {
		// await this.appRunnerService.removeAppByName(name);
	}
}
