import { Logger, Module } from '@nestjs/common';
import {
	AppRunnerService,
	ControllersService,
	ExtensionsService,
	JobRunnerService,
} from './services';
import { DatabaseModule } from '../database';
import { GitModule } from '../git';
import { rabbitConfig } from '../../configs';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum, ExchangeTypeEnum } from '../../configs/types';

@Module({
	imports: [
		DatabaseModule,
		GitModule,
		RabbitMQModule.forRoot(RabbitMQModule, {
			uri: rabbitConfig.url,
			enableControllerDiscovery: true,
			connectionInitOptions: { wait: true },
			logger: new Logger(RabbitMQModule.name),
			exchanges: [
				{
					name: ExchangeEnum.JobUpdate,
					type: ExchangeTypeEnum.Fanout,
					createExchangeIfNotExists: true,
				},
			],
		}),
	],
	providers: [
		AppRunnerService,
		ExtensionsService,
		JobRunnerService,
		ControllersService,
	],
	exports: [
		AppRunnerService,
		ExtensionsService,
		JobRunnerService,
		ControllersService,
	],
})
export class AppRunnerModule {}
