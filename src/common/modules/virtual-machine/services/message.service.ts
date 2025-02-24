import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { parentPort } from 'worker_threads';
import { HttpException } from '@nestjs/common/exceptions/http.exception';

@Injectable()
export class MessageService implements OnModuleInit {
	private requestHandlers: Map<string, (request: any) => any | Promise<any>>;

	constructor() {
		this.requestHandlers = new Map();
	}

	onModuleInit(): void {
		parentPort!.on('message', async (message: any) => {
			const { requestId, pattern, data } = message;

			try {
				const handler = this.requestHandlers.get(pattern);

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
				this.handleError(error, requestId);
			}
		});
	}

	private handleError(error: HttpException | any, requestId: string) {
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

	registerHandler(
		pattern: string,
		handler: (request: any) => any | Promise<any>,
	): void {
		this.requestHandlers.set(pattern, handler);
	}
}
