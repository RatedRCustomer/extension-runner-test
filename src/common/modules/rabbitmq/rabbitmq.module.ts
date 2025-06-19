import { Logger, Module } from '@nestjs/common';
import { ExchangeEnum, ExchangeTypeEnum, rabbitConfig } from '../../configs';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { AppPermissionsService, JobPublisherService } from './services';

@Module({
	providers: [JobPublisherService, AppPermissionsService],
	imports: [
		RabbitMQModule.forRoot(RabbitMQModule, {
			uri: rabbitConfig.url,
			enableControllerDiscovery: true,
			connectionInitOptions: { wait: true },
			logger: new Logger(RabbitMQModule.name),
			exchanges: [
				{
					name: ExchangeEnum.JobScheduler,
					type: ExchangeTypeEnum.Fanout,
					createExchangeIfNotExists: true,
				},
				{
					name: ExchangeEnum.QueryHooks,
					type: ExchangeTypeEnum.Direct,
					createExchangeIfNotExists: true,
				},
			],
			defaultRpcErrorHandler: (err) => {},
		}),
	],
	exports: [JobPublisherService, RabbitMQModule, AppPermissionsService],
})
export class RabbitMqModule {}
