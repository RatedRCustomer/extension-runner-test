import { Logger, Module } from '@nestjs/common';
import { ExchangeEnum, ExchangeTypeEnum, rabbitConfig } from '../../configs';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { AmqpApplicationsService, RmqAppService } from './services';
import { CacheModule } from '../cache';

@Module({
	imports: [
		CacheModule,
		RabbitMQModule.forRoot(RabbitMQModule, {
			uri: rabbitConfig.url,
			prefetchCount: rabbitConfig.prefetchCount,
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
				{
					name: ExchangeEnum.EntityBuilder,
					type: ExchangeTypeEnum.Direct,
					createExchangeIfNotExists: true,
				},
				{
					name: ExchangeEnum.Applications,
					type: ExchangeTypeEnum.Direct,
					createExchangeIfNotExists: true,
				},
				{
					name: ExchangeEnum.AuthService,
					type: ExchangeTypeEnum.Direct,
					createExchangeIfNotExists: true,
				},
			],
		}),
	],
	providers: [AmqpApplicationsService, RmqAppService],
	exports: [RabbitMQModule, AmqpApplicationsService, RmqAppService],
})
export class RabbitMqModule {}
