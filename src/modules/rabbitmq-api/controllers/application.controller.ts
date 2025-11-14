import { Controller, UseFilters } from '@nestjs/common';
import {
	QueueOptions,
	RabbitHeader,
	RabbitPayload,
	RabbitRPC,
} from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum, RabbitQueuesEnum } from '../../../common';
import { RabbitMqExceptionFilter } from '../rabbitmq-exception.filter';
import { MessagePropertyHeaders } from 'amqplib';

const queueOptions: QueueOptions = {
	messageTtl: 20_000,
	durable: true,
};

@Controller()
export class ApplicationController {
	@RabbitRPC({
		queueOptions,
		exchange: ExchangeEnum.Applications,
		queue: RabbitQueuesEnum.BeforeQuery,
		routingKey: 'before',
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async runApplication(
		@RabbitPayload()
		message: { query: any },
		@RabbitHeader()
		headers: MessagePropertyHeaders,
	) {
		// const options = this.headersToQueryOptions(headers);
		return {
			result: 'OK',
		};
	}
}
