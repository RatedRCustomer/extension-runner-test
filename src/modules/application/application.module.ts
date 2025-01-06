import { Logger, Module } from '@nestjs/common';
import {
	CustomRequestController,
	EnvController,
	JobController,
	AppController,
} from './controllers';
import { AppRunnerModule, DatabaseModule, rabbitConfig } from '../../common';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';

@Module({
	imports: [
		DatabaseModule,
		AppRunnerModule,
		RabbitMQModule.forRoot(RabbitMQModule, {
			uri: rabbitConfig.url,
			enableControllerDiscovery: true,
			connectionInitOptions: { wait: true },
			logger: new Logger(RabbitMQModule.name),
			exchanges: [
				{
					name: 'job_api',
					type: 'topic',
					createExchangeIfNotExists: true,
				},
			],
		}),
	],
	controllers: [
		EnvController,
		CustomRequestController,
		JobController,
		AppController,
	],
})
export class ApplicationModule {}
