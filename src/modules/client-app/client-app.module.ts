import { Logger, Module } from '@nestjs/common';
import { ClientAppController } from './controllers';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { AppRunnerModule, rabbitConfig } from '../../common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ErrorInterceptor } from './error.interceptor';

@Module({
	imports: [
		AppRunnerModule,
		RabbitMQModule.forRoot(RabbitMQModule, {
			uri: rabbitConfig.url,
			enableControllerDiscovery: true,
			connectionInitOptions: { wait: true },
			logger: new Logger(RabbitMQModule.name),
			exchanges: [
				{
					name: 'application_api',
					type: 'topic',
					createExchangeIfNotExists: true,
				},
			],
		}),
	],
	providers: [
		{
			provide: APP_INTERCEPTOR,
			useClass: ErrorInterceptor,
		},
	],
	controllers: [ClientAppController],
})
export class ClientAppModule {}
