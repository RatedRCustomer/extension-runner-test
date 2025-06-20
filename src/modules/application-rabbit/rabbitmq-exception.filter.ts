import {
	Catch,
	ArgumentsHost,
	ExceptionFilter,
	HttpStatus,
	HttpException,
} from '@nestjs/common';

@Catch()
export class RabbitMqExceptionFilter implements ExceptionFilter {
	catch(exception: any, host: ArgumentsHost) {
		const errorResponse = {
			message: exception.message || 'Iternal Application Error',
			statusCode:
				exception instanceof HttpException
					? exception.getStatus()
					: exception.status ||
						exception.statusCode ||
						HttpStatus.INTERNAL_SERVER_ERROR,
			stack: exception.stack || undefined,
			timestamp: new Date().toISOString(),
		};

		return {
			error: errorResponse,
		};
	}
}
