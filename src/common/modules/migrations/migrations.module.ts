import { Module } from '@nestjs/common';
import { MigrationsService } from './services';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {
	entityBuilderDefinition,
	entityBuilderPackageNames,
} from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../configs';

@Module({
	imports: [
		ClientsModule.register([
			{
				name: 'ENTITY_BUILDER_PACKAGE',
				transport: Transport.GRPC,
				options: {
					url: entityBuilderConfig.url,
					package: entityBuilderPackageNames,
					packageDefinition: entityBuilderDefinition,
					maxReceiveMessageLength: 100 * 1024 * 1024,
					maxSendMessageLength: 100 * 1024 * 1024,
				},
			},
		]),
	],
	providers: [MigrationsService],
	exports: [MigrationsService],
})
export class MigrationsModule {}
