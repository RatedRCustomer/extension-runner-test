import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
	MicroserviceOptions,
	RpcException,
	Transport,
} from '@nestjs/microservices';
import { RpcErrorFilter } from './rpc-exception.filter';
import { ReflectionService } from '@grpc/reflection';
import {
	extensionRunnerDefinition,
	extensionRunnerPackageNames,
} from '@suppa/proto-definitions';
import { appConfig, winstonConfig } from '../common';
import { WinstonModule } from 'nest-winston';
import { LoggingInterceptor } from './logging.interceptor';

process.on('uncaughtException', (err: Error) => {
	Logger.error({ message: err.message, name: err.name }, err.stack);
});

const bootstrap = async (): Promise<void> => {
	const app = await NestFactory.createMicroservice<MicroserviceOptions>(
		AppModule,
		{
			transport: Transport.GRPC,
			options: {
				package: extensionRunnerPackageNames,
				packageDefinition: extensionRunnerDefinition,
				url: '0.0.0.0:' + appConfig.server.port,
				onLoadPackageDefinition: (pkg, server) => {
					new ReflectionService(pkg).addToServer(server);
				},
			},
			logger: WinstonModule.createLogger(winstonConfig),
		},
	);

	app.enableShutdownHooks();
	app.useGlobalPipes(new ValidationPipe());
	app.useGlobalFilters(new RpcErrorFilter());
	app.useGlobalInterceptors(new LoggingInterceptor());

	await app.listen();
};

void bootstrap();
