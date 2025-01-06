import { Module } from '@nestjs/common';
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

@Module({
	imports: [
		DatabaseModule,
		GitModule,
		RabbitMQModule.forRoot(RabbitMQModule, {
			uri: rabbitConfig.url,
			enableControllerDiscovery: true,
			connectionInitOptions: { wait: true },
			exchanges: [
				{
					name: 'job_api',
					type: 'topic',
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
