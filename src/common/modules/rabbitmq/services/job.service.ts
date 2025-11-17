import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { JobWithSchema, RoutingKey } from '../types';
import { ExchangeEnum } from '../../../configs';
import { amqpRequest } from '../helpers';

const MESSAGE_TIMEOUT = 10_000;

@Injectable()
export class JobService {
	constructor(private readonly amqpConnection: AmqpConnection) {}

	async getJobs(): Promise<JobWithSchema[]> {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.GetJobs,
			timeout: MESSAGE_TIMEOUT,
		});
	}
}
