import { Controller, UseFilters } from '@nestjs/common';
import {
	QueueOptions,
	RabbitHeader,
	RabbitPayload,
	RabbitRPC,
} from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum, ExtensionsService } from '../../../common';
import { MessagePropertyHeaders } from 'amqplib';
import { QueryOptions } from '@suppa/sdk';
import { ApplicationRoutingKey, QueuesEnum } from '../enums';
import { RabbitMqExceptionFilter } from '../rabbitmq-exception.filter';

const queueOptions: QueueOptions = {
	messageTtl: 20_000,
	durable: true,
};

@Controller()
export class AppHookController {
	constructor(private readonly extensionsService: ExtensionsService) {}

	@RabbitRPC({
		queueOptions,
		exchange: ExchangeEnum.Applications,
		queue: QueuesEnum.HookBefore,
		routingKey: ApplicationRoutingKey.HookBefore,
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
		exchange: ExchangeEnum.Applications,
		queue: QueuesEnum.HookAfter,
		routingKey: ApplicationRoutingKey.HookAfter,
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
