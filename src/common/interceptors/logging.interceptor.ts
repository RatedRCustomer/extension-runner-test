import {
	CallHandler,
	ExecutionContext,
	Injectable,
	Logger,
	NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { FastifyRequest } from 'fastify';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		if (context.getType() !== 'http') return next.handle();

		const start = performance.now();

		const ctx = context.switchToHttp();
		const { body, headers, params, url } = ctx.getRequest<FastifyRequest>();

		const traceId = headers['trace-id'];

		return next.handle().pipe(
			tap((response) => {
				const end = performance.now();

				Logger.debug({
					traceId,
					request: { url, headers, params, body },
					response,
					time: Number((end - start).toFixed(3)),
				});
			}),
		);
	}
}
