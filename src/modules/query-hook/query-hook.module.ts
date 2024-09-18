import { Module } from '@nestjs/common';
import { QueryHookController } from './controllers';
import { entityBuilderConfig } from '../../common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {
	entityBuilderDefinition,
	entityBuilderPackageNames,
} from '@suppa/proto-definitions';
import { HookModule } from '../../common/modules/hook';

@Module({
	imports: [
		HookModule,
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
	controllers: [QueryHookController],
})
export class QueryHookModule {}
