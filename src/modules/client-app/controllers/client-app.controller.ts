import { Controller } from '@nestjs/common';
import {
	QueueOptions,
	RabbitHeader,
	RabbitPayload,
	RabbitRequest,
	RabbitRPC,
} from '@golevelup/nestjs-rabbitmq';
import { Message, MessagePropertyHeaders } from 'amqplib';
import { ControllersService } from '../../../common';

const queueOptions: QueueOptions = {
	durable: true,
	messageTtl: 20_000,
};

@Controller()
export class ClientAppController {
	constructor(private readonly controllersService: ControllersService) {}

	@RabbitRPC({
		queueOptions,
		exchange: 'application_api',
		routingKey: '#',
		queue: 'application_controller_request',
	})
	async applicationMethod(
		@RabbitPayload() message: any,
		@RabbitHeader() rabbitHeaders: MessagePropertyHeaders,
		@RabbitRequest() request: Message,
	) {
		const { body, headers, tokenPayload, params, url } = message;
		const routingKey = request.fields.routingKey;
		console.log({ routingKey });

		return await this.controllersService.runControllerMethod(
			rabbitHeaders.httpMethod,
			routingKey,
			{ body, headers, params, url },
			{
				tokenPayload,
				schema: tokenPayload.tenant.schema,
				traceId: rabbitHeaders.traceId,
				table: '',
			},
		);
	}
}
