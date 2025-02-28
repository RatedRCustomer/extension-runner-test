import { All, Controller, Req, Headers, Param } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { MethodTypeEnum } from '@suppa/sdk';
import { ControllersService } from '../../../common';

@Controller('custom-request')
export class CustomRequestController {
	constructor(private readonly controllersService: ControllersService) {}

	@All('*')
	async customRequest(
		@Headers() headers: FastifyRequest['headers'],
		@Param() params: Record<string, string | undefined>,
		@Req() request: FastifyRequest,
	): Promise<any> {
		const { method } = request;

		const traceId = headers['trace-id'] as string;
		const url = params['*'] as string;

		params['*'] = undefined;

		return await this.controllersService.runControllerMethod(
			method as MethodTypeEnum,
			url,
			request,
			{
				tokenPayload: request.tokenPayload,
				schema: request.tenant.schema,
				traceId,
				table: '',
			},
		);
	}
}
