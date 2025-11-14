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
import { MessagePropertyHeaders } from 'amqplib';
import { QueryOptions } from '@suppa/sdk';

const queueOptions: QueueOptions = {
	messageTtl: 20_000,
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
		headers: MessagePropertyHeaders,
	) {
		const options = this.headersToQueryOptions(headers);

		return {
			result: await this.extensionsService.beforeQuery(
				headers.queryType,
				message.query,
				options,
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
			records: any[];
		},
		@RabbitHeader()
		headers: MessagePropertyHeaders,
	) {
		const options = this.headersToQueryOptions(headers);

		return {
			result: await this.extensionsService.afterQuery(
				headers.queryType,
				message.records,
				options,
			),
		};
	}

	private headersToQueryOptions(
		headers: MessagePropertyHeaders,
	): QueryOptions {
		return {
			tokenPayload: JSON.parse(headers['token-payload']),
			customData: JSON.parse(headers['custom-data'] || '{}'),
			entityName: headers['entity-name'],
			traceId: headers['trace-id'],
			timezone: headers['x-timezone'],
			sudo: Boolean(headers['sudo']),
		};
	}
}
