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
					name: ExchangeEnum.JobScheduler,
					type: ExchangeTypeEnum.Fanout,
					createExchangeIfNotExists: true,
				},
			],
		}),
	],
	exports: [JobPublisherService],
})
export class RabbitModule {}
