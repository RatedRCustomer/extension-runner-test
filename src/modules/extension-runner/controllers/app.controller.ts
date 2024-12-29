import {
	Body,
	Controller,
	Delete,
	Inject,
	OnModuleInit,
	Param,
	Post,
	Request,
	Headers,
	All,
} from '@nestjs/common';
import { createMetadata } from '@suppa/proto-definitions';
import { FastifyRequest } from 'fastify';
import { firstValueFrom } from 'rxjs';
import { AppRunnerService } from '../../../common';

@Controller('app')
export class AppController {
	constructor(private readonly appRunnerService: AppRunnerService) {}

	// @Post('register')
	// async registerApp(
	// 	@Body() body: RegisterAppDto,
	// 	@Request() { tokenPayload }: FastifyRequest,
	// ): Promise<void> {
	// 	const metadata = createMetadata({
	// 		tokenPayload: JSON.stringify(tokenPayload),
	// 	});
	//
	// 	const result = this.repositoryService.registerApp(body, metadata);
	//
	// 	await firstValueFrom(result);
	// }

	@Post('reload/:name')
	async reloadApp(@Param('name') appName: string): Promise<void> {
		await this.appRunnerService.reloadApp(appName);
	}

	// @Delete('remove/:name')
	// async removeApp(
	// 	@Param('name') name: string,
	// 	@Request() { tokenPayload }: FastifyRequest,
	// ): Promise<void> {
	// 	const metadata = createMetadata({
	// 		tokenPayload: JSON.stringify(tokenPayload),
	// 	});
	//
	// 	const result = this.repositoryService.removeApp({ name }, metadata);
	//
	// 	await firstValueFrom(result);
	// }
	//
	@All('custom/*')
	async callApplicationMethod(
		@Param('*') routingKey: string,
		@Request() request: FastifyRequest,
	) {
		const { body, headers, params, method, url, tokenPayload } = request;

		return this.amqpConnection.request({
			timeout: APP_REQUEST_TIMEOUT,
			expiration: APP_REQUEST_TIMEOUT,
			payload: {
				body,
				headers,
				params,
				tokenPayload,
				url,
			},
			headers: {
				httpMethod: method,
				traceId: headers['trace-id'],
			},
			exchange: 'application_api',
			routingKey,
		});
	}
}
