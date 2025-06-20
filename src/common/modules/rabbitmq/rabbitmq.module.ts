import { Logger, Module } from '@nestjs/common';
import { ExchangeEnum, ExchangeTypeEnum, rabbitConfig } from '../../configs';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { AmqpApplicationsService, AmqpJobsService } from './services';

@Module({
	providers: [AmqpJobsService, AmqpApplicationsService],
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
				},
				{
					name: ExchangeEnum.QueryHooks,
					type: ExchangeTypeEnum.Direct,
				},
				{
					name: ExchangeEnum.EntityBuilder,
					type: ExchangeTypeEnum.Direct,
				},
			],
			defaultRpcErrorHandler: (err) => {},
		}),
	],
	exports: [AmqpJobsService, RabbitMQModule, AmqpApplicationsService],
})
export class RabbitMqModule {}
