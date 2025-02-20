import { parentPort, isMainThread } from 'worker_threads';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { InternalServerErrorException } from '@nestjs/common';
import { WorkerServer } from './worker.server';

const bootstrap = async (): Promise<void> => {
	try {
		if (isMainThread) throw new Error('Main Thread');

		const app = await NestFactory.createMicroservice(AppModule, {
			strategy: new WorkerServer(),
		});

		app.enableShutdownHooks();

		await app.listen();

		parentPort!.postMessage({ requestId: 0, result: 'App started.' });
	} catch (error) {
		parentPort!.postMessage({
			id: 0,
			error: new InternalServerErrorException(error),
		});
	}
};

void bootstrap();
