import {
	Server,
	CustomTransportStrategy,
	MessageHandler,
} from '@nestjs/microservices';
import { isMainThread, parentPort } from 'worker_threads';
import {
	InternalServerErrorException,
	NotFoundException,
	HttpException,
	HttpStatus,
} from '@nestjs/common';
import { firstValueFrom, isObservable } from 'rxjs';

export class WorkerServer extends Server implements CustomTransportStrategy {
	listen(callback: () => void) {
		if (isMainThread)
			throw new Error('This process is not running as a Worker.');

		parentPort!.on('message', async (message: any) => {
			const { requestId, pattern, data } = message;

			try {
				const handler = this.getHandlerByPattern(pattern);

				if (!handler)
					throw new NotFoundException(
						`Pattern ${pattern} in worker not implemented`,
					);

				let response = await handler(data);

				if (isObservable(response)) {
					response = await firstValueFrom(response);
				}

				parentPort!.postMessage({
					requestId,
					response,
				});
			} catch (error) {
				if (error instanceof HttpException) {
					parentPort!.postMessage({
						requestId,
						error: {
							message: error.message,
							status: error.getStatus(),
							response: error.getResponse(),
						},
					});
				} else {
					parentPort!.postMessage({
						requestId,
						error: { message: error.message },
					});
				}
			}
		});

		callback();
	}

	close() {
		process.exit(0);
	}
}
