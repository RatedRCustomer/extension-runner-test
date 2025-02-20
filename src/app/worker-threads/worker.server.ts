import { Server, CustomTransportStrategy } from '@nestjs/microservices';
import { isMainThread, parentPort } from 'worker_threads';
import {
	InternalServerErrorException,
	NotFoundException,
	HttpException,
} from '@nestjs/common';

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

				const response = await handler(data);

				parentPort!.postMessage({
					requestId,
					response,
				});
			} catch (error) {
				parentPort!.postMessage({
					requestId,
					error:
						error instanceof HttpException
							? error
							: new InternalServerErrorException(error),
				});
			}
		});

		callback();
	}

	close() {
		process.exit(0);
	}
}
