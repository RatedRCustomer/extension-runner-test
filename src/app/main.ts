import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { RpcErrorFilter } from './filters';
import { ReflectionService } from '@grpc/reflection';
import {
	extensionRunnerDefinition,
	extensionRunnerPackageNames,
} from '@suppa/proto-definitions';
import { appConfig } from '../common';

process.on('uncaughtException', (err: Error) => {
	console.log(err);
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
		},
	);

	app.enableShutdownHooks();
	app.useGlobalPipes(new ValidationPipe());
	app.useGlobalFilters(new RpcErrorFilter());

	await app.listen();
};

void bootstrap();
