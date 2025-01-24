import { Catch, ArgumentsHost, ExceptionFilter } from '@nestjs/common';

@Catch()
export class RabbitMqExceptionFilter implements ExceptionFilter {
	catch(exception: Error, host: ArgumentsHost) {
		const errorResponse = {
			message:
				'Application Error: ' + exception?.message ||
				'Iternal Application Error',
			stack: exception.stack || undefined,
			timestamp: new Date().toISOString(),
		};

		return {
			error: errorResponse,
		};
	}
}
