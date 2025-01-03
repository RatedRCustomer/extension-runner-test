import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Transport } from '@nestjs/microservices';
import { ReflectionService } from '@grpc/reflection';
import {
	extensionRunnerDefinition,
	extensionRunnerPackageNames,
} from '@suppa/proto-definitions';
import { appConfig, winstonConfig } from '../common';
import { WinstonModule } from 'nest-winston';
import { LoggingInterceptor } from './logging.interceptor';
import {
	FastifyAdapter,
	NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { HttpExceptionFilter } from './http-exception.filter';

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

	app.connectMicroservice({
		transport: Transport.GRPC,
		options: {
			package: extensionRunnerPackageNames,
			packageDefinition: extensionRunnerDefinition,
			url: '0.0.0.0:' + appConfig.server.http2Port,
			onLoadPackageDefinition: (pkg: any, server: any) => {
				new ReflectionService(pkg).addToServer(server);
			},
		},
	});

	app.enableShutdownHooks();
	app.useGlobalPipes(new ValidationPipe());
	app.useGlobalFilters(new HttpExceptionFilter());
	app.useGlobalInterceptors(new LoggingInterceptor());

	const port = appConfig.server.httpPort;

	await app.startAllMicroservices();
	await app.listen(port, '0.0.0.0');

	Logger.log(`Server started on port ${port}`, 'NestFastifyApplication');
};

void bootstrap();
