import { parentPort, isMainThread } from 'worker_threads';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { InternalServerErrorException } from '@nestjs/common';

const LOG_LEVEL = 'debug';
const orig = console[LOG_LEVEL];

console[LOG_LEVEL] = (...args) => {
	orig(`[${LOG_LEVEL.toUpperCase()}]`, ...args);
};

process.on('uncaughtException', (err: Error) => {
	console.error({ message: err.message, name: err.name }, err.stack);
});

process.on('unhandledRejection', (err: Error) => {
	console.error({ message: err.message, name: err.name }, err.stack);
});

const bootstrap = async (): Promise<void> => {
	try {
		if (isMainThread) throw new Error('Main Thread');

		const app = await NestFactory.createApplicationContext(AppModule, {
			// strategy: new WorkerServer(),
			logger: console,
		});

		app.enableShutdownHooks();

		await app.init();

		parentPort!.postMessage({ requestId: 0, result: 'App started.' });
	} catch (error) {
		parentPort!.postMessage({
			id: 0,
			error: new InternalServerErrorException(error),
		});

		process.exit(1);
	}
};

void bootstrap();
