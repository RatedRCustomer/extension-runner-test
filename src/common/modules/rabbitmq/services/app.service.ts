import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { ApplicationWithSchema, RoutingKey } from '../types';
import { ExchangeEnum } from '../../../configs';
import { amqpRequest } from '../helpers';

const MESSAGE_TIMEOUT = 10_000;

@Injectable()
export class AppService {
	constructor(private readonly amqpConnection: AmqpConnection) {}

	async getApplications(): Promise<ApplicationWithSchema[]> {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.GetApplications,
			timeout: MESSAGE_TIMEOUT,
		});
	}
}
