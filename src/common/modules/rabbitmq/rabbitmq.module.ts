import { Logger, Module } from '@nestjs/common';
import { ExchangeEnum, ExchangeTypeEnum, rabbitConfig } from '../../configs';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { AmqpApplicationsService, AppService, JobService } from './services';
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
					name: ExchangeEnum.Applications,
					type: ExchangeTypeEnum.Topic,
				},
			],
		}),
	],
	providers: [AmqpApplicationsService, AppService, JobService],
	exports: [RabbitMQModule, AmqpApplicationsService, AppService, JobService],
})
export class RabbitMqModule {}
