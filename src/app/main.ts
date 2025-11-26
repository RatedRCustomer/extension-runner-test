import { BadRequestException, Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
	appConfig,
	winstonConfig,
	LoggingInterceptor,
	HttpExceptionFilter,
} from '../common';
import { WinstonModule } from 'nest-winston';
import {
	FastifyAdapter,
	NestFastifyApplication,
} from '@nestjs/platform-fastify';

/**
 * "import * as workerApp" need it for a building file
 */
import * as workerApp from './worker/main';

process.on('uncaughtException', (err: Error) => {
	Logger.error({ message: err.message, name: err.name }, err.stack);
});

const bootstrap = async (): Promise<void> => {
	const { default: parseJson } = await import('parse-json');
	const app = await NestFactory.create<NestFastifyApplication>(
		AppModule,
		new FastifyAdapter(),
		{
			logger: WinstonModule.createLogger(winstonConfig),
		},
	);

	await app.init();

	const fastifyInstance = app.getHttpAdapter().getInstance();
	const nestLogger = new Logger('HttpRawBody');

	fastifyInstance.removeContentTypeParser('application/json');
	fastifyInstance.addContentTypeParser(
		'application/json',
		{ parseAs: 'string' },
		(request, body, done) => {
			const rawBody = body as string;

			try {
				const parsed = parseJson(rawBody);
				done(null, parsed);
			} catch (err) {
				const error = err as Error;

				nestLogger.error({
					url: request.url,
					method: request.method,
					headers: request.headers,
					rawBodyPreview: rawBody.substring(0, 5000),
					rawBodyLength: rawBody.length,
					stack: error.stack,
					message: error.message,
				});

				const message =
					error.message?.split('\n')?.[0] || 'Invalid JSON body';

				done(new BadRequestException(message));
			}
		},
	);

	app.enableShutdownHooks();
	app.useGlobalPipes(new ValidationPipe());
	app.useGlobalFilters(new HttpExceptionFilter());
	app.useGlobalInterceptors(new LoggingInterceptor());

	const port = appConfig.server.port;

	await app.listen(port, appConfig.nodeEnv === 'local' ? '' : '0.0.0.0');

	Logger.log(`Server started on port ${port}`, 'NestFastifyApplication');
};

void bootstrap();
