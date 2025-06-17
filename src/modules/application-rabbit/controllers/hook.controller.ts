import { Controller, UseFilters } from '@nestjs/common';
import {
	QueueOptions,
	RabbitHeader,
	RabbitPayload,
	RabbitRPC,
} from '@golevelup/nestjs-rabbitmq';
import {
	ExchangeEnum,
	ExtensionsService,
	RabbitQueuesEnum,
} from '../../../common';
import { RabbitMqExceptionFilter } from '../rabbitmq-exception.filter';

const queueOptions: QueueOptions = {
	messageTtl: 10_000,
	durable: true,
};

@Controller()
export class HookController {
	constructor(private readonly extensionsService: ExtensionsService) {}

	@RabbitRPC({
		queueOptions,
		exchange: ExchangeEnum.QueryHooks,
		queue: RabbitQueuesEnum.BeforeQuery,
		routingKey: 'before',
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async beforeHook(
		@RabbitPayload()
		message: { query: any },
		@RabbitHeader()
		headers: any,
	) {
		return {
			result: await this.extensionsService.beforeQuery(
				headers.queryType,
				message.query,
				{
					...headers,
					customData: {
						counter: headers['counter'],
					},
				},
			),
		};
	}

	@RabbitRPC({
		queueOptions,
		exchange: ExchangeEnum.QueryHooks,
		queue: RabbitQueuesEnum.AfterQuery,
		routingKey: 'after',
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async afterHook(
		@RabbitPayload()
		message: {
			records: any;
		},
		@RabbitHeader()
		headers: any,
	) {
		return {
			result: await this.extensionsService.afterQuery(
				headers.queryType,
				message.records,
				{
					...headers,
					customData: {
						counter: headers['counter'],
					},
				},
			),
		};
	}
}
