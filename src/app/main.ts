import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
	appConfig,
	winstonConfig,
	LoggingInterceptor,
	HttpExceptionFilter,
	PayloadGuard,
} from '../common';
import { WinstonModule } from 'nest-winston';
import {
	FastifyAdapter,
	NestFastifyApplication,
} from '@nestjs/platform-fastify';

/**
 * "import * as workerApp" need it for a building file
 */
import * as workerApp from './worker-threads/main';

process.on('uncaughtException', (err: Error) => {
	Logger.error({ message: err.message, name: err.name }, err.stack);
});

const bootstrap = async (): Promise<void> => {
	const app = await NestFactory.create<NestFastifyApplication>(
		AppModule,
		new FastifyAdapter(),
		{
			logger: WinstonModule.createLogger(winstonConfig),
		},
	);

	app.enableShutdownHooks();
	app.useGlobalPipes(new ValidationPipe());
	app.useGlobalGuards(new PayloadGuard());
	app.useGlobalFilters(new HttpExceptionFilter());
	app.useGlobalInterceptors(new LoggingInterceptor());

	const port = appConfig.server.port;

	await app.listen(port, appConfig.nodeEnv === 'local' ? '' : '0.0.0.0');

	Logger.log(`Server started on port ${port}`, 'NestFastifyApplication');
};

void bootstrap();
