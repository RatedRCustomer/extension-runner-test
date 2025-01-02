import {
	CallHandler,
	ExecutionContext,
	Injectable,
	Logger,
	NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Metadata } from '@grpc/grpc-js';
import { isRabbitContext } from '@golevelup/nestjs-rabbitmq';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		if (context.getType() !== 'rpc') return next.handle();

		const rpc = context.switchToRpc();
		const metadata = rpc.getContext<Metadata>();
		const data = rpc.getData();

		const traceId = metadata.get('traceId')?.[0] || null;
		const start = performance.now();

		return next.handle().pipe(
			tap((response) => {
				const end = performance.now();

				Logger.debug({
					traceId,
					request: data,
					response,
					time: Number((end - start).toFixed(3)),
				});
			}),
		);
	}
}
