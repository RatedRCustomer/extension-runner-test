import {
	All,
	Controller,
	Req,
	UnauthorizedException,
	Headers,
	Param,
} from '@nestjs/common';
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

		if (!headers['token-payload'])
			throw new UnauthorizedException(
				'"Token-Payload" in headers not found',
			);

		const tokenPayload = JSON.parse(headers['token-payload'] as string);
		const traceId = headers['trace-id'] as string;
		const timezone = headers['x-timezone'] as string;
		const url = params['*'] as string;

		params['*'] = undefined;

		return await this.controllersService.runControllerMethod(
			method as MethodTypeEnum,
			url,
			request,
			{
				tokenPayload,
				traceId,
				entityName: 'not init',
				timezone,
			},
		);
	}
}
