import { BadRequestException, Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
	appConfig,
	HttpExceptionFilter,
	LoggingInterceptor,
	winstonConfig,
} from '../common';
import { WinstonModule } from 'nest-winston';
import {
	FastifyAdapter,
	NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { PassThrough } from 'stream';

/**
 * "import * as workerApp" need it for a building file
 */
import * as workerApp from './worker/main';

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

	const fastifyInstance = app.getHttpAdapter().getInstance();

	const nestLogger = new Logger('HttpRawBody');

	// Adding a 'preParsing' hook that will trigger before parsing the request body.
	fastifyInstance.addHook('preParsing', (request, reply, payload, done) => {
		if (request.headers['content-type']?.includes('application/json')) {
			const chunks: Buffer[] = [];

			const loggerStream = new PassThrough();
			const parserStream = new PassThrough();

			loggerStream.on('data', (chunk) => {
				chunks.push(chunk);
			});

			loggerStream.on('end', async () => {
				const { default: parseJson } = await import('parse-json');
				const rawBody = Buffer.concat(chunks).toString('utf8');

				try {
					parseJson(rawBody);
					done(null, parserStream);
				} catch (err) {
					const error = err as Error;

					nestLogger.error({
						url: request.url,
						method: request.method,
						headers: request.headers,
						rawBodyPreview: rawBody?.substring(0, 5000),
						rawBodyLength: rawBody?.length,
						stack: error.stack,
						message: error.message,
					});

					done(
						new BadRequestException(
							error?.message?.split('\n')?.[0] ||
								'Invalid JSON body',
						),
					);
				}
			});

			// Pipe the incoming stream to both new streams.
			payload.pipe(loggerStream);
			payload.pipe(parserStream);
		} else {
			done(null, payload);
		}
	});

	app.enableShutdownHooks();
	app.useGlobalPipes(new ValidationPipe());
	app.useGlobalFilters(new HttpExceptionFilter());
	app.useGlobalInterceptors(new LoggingInterceptor());

	const port = appConfig.server.port;

	await app.listen(port, appConfig.nodeEnv === 'local' ? '' : '0.0.0.0');

	Logger.log(`Server started on port ${port}`, 'NestFastifyApplication');
};

void bootstrap();
