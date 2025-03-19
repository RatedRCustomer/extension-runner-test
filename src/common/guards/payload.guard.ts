import {
	CanActivate,
	ExecutionContext,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import 'fastify';
import { IAccountPayload } from '@suppa/proto-definitions';
import { isString } from 'lodash';

@Injectable()
export class PayloadGuard implements CanActivate {
	async canActivate(context: ExecutionContext): Promise<boolean> {
		if (context.getType() !== 'http') return true;

		const request = context.switchToHttp().getRequest<FastifyRequest>();
		const tokenPayloadHeader = request.headers['token-payload'] as string;

		if (!tokenPayloadHeader || !isString(tokenPayloadHeader))
			throw new UnauthorizedException(
				'"token-payload" in headers not found',
			);

		const payload: IAccountPayload = JSON.parse(tokenPayloadHeader);

		if (!payload.tenant?.id) {
			throw new UnauthorizedException('Tenant in tokenPayload not found');
		}

		request.tokenPayload = payload;
		request.tenant = payload.tenant;

		return true;
	}
}

declare module 'fastify' {
	interface FastifyRequest {
		tokenPayload: IAccountPayload;
		tenant: {
			id: number;
			schema: string;
		};
	}
}
