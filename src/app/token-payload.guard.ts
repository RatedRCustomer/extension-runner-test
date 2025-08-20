import {
	CanActivate,
	ExecutionContext,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FastifyRequest } from 'fastify';
import { TokenPayload } from '@suppa/sdk';
import 'fastify';
import { IS_PUBLIC_KEY } from '../common';

@Injectable()
export class TokenPayloadGuard implements CanActivate {
	constructor(private readonly reflector: Reflector) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		if (this.isPublicMethod(context)) return true;
		if (context.getType() !== 'http') return true;

		const request = context.switchToHttp().getRequest<FastifyRequest>();

		request.tokenPayload = await this.validateToken(request);

		return true;
	}

	async validateToken(request: FastifyRequest): Promise<TokenPayload> {
		const tokenPayload = request.headers['token-payload'] as string;

		if (!tokenPayload)
			throw new UnauthorizedException('Token payload not found.');

		try {
			return JSON.parse(tokenPayload);
		} catch (error) {
			throw new UnauthorizedException('Token payload is invalid.');
		}
	}

	private isPublicMethod(context: ExecutionContext): boolean {
		return this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
			context.getHandler(),
			context.getClass(),
		]);
	}
}

declare module 'fastify' {
	interface FastifyRequest {
		tokenPayload: TokenPayload;
	}
}
