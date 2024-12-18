import {
	CallHandler,
	ExecutionContext,
	Injectable,
	Logger,
	NestInterceptor,
} from '@nestjs/common';
import { catchError, Observable, of, throwError } from 'rxjs';
import { isRabbitContext } from '@golevelup/nestjs-rabbitmq';

@Injectable()
export class ErrorInterceptor implements NestInterceptor {
	private readonly logger = new Logger(ErrorInterceptor.name);

	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		if (!isRabbitContext(context)) return next.handle();

		return next.handle().pipe(
			catchError((error) => {
				this.logger.error(`Error processing message: ${error.message}`);
				return of({
					error: error.toString(),
				});
			}),
		);
	}
}
