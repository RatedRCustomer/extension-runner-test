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
	THookName,
} from '../../../common';
import { RabbitMqExceptionFilter } from '../rabbitmq-exception.filter';

const queueOptions: QueueOptions = {
	messageTtl: 10_000,
	durable: true,
};

@Controller()
export class HookController {
	constructor(private readonly hookService: ExtensionsService) {}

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
			result: await this.hookService.beforeQuery(
				headers.queryType,
				message.query,
				headers,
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
			result: await this.hookService.afterQuery(
				headers.queryType,
				message.records,
				headers,
			),
		};
	}
}
