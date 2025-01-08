import { Logger, Module } from '@nestjs/common';
import { rabbitConfig } from '../../configs';
import { ExchangeEnum, ExchangeTypeEnum } from '../../configs/types';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { JobPublisherService } from './services';

@Module({
	providers: [JobPublisherService],
	imports: [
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
				{
					name: ExchangeEnum.JobSchedule,
					type: ExchangeTypeEnum.Fanout,
					createExchangeIfNotExists: true,
				},
				{
					name: ExchangeEnum.JobCancel,
					type: ExchangeTypeEnum.Fanout,
					createExchangeIfNotExists: true,
				},
			],
		}),
	],
	exports: [JobPublisherService],
})
export class RabbitModule {}
