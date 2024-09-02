import { Module } from '@nestjs/common';
import { AuthController } from './controllers';
import {
	DatabaseModule,
	entityBuilderConfig,
} from '../../common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {
	entityBuilderDefinition,
	entityBuilderPackageNames,
} from '@suppa/proto-definitions';

@Module({
	imports: [
		DatabaseModule,
		ClientsModule.register([
			{
				name: 'ENTITY_BUILDER_PACKAGE',
				transport: Transport.GRPC,
				options: {
					package: entityBuilderPackageNames,
					packageDefinition: entityBuilderDefinition,
					url: entityBuilderConfig.url,
				},
			},
		]),
	],
	controllers: [AuthController],
})
export class AuthModule {}
