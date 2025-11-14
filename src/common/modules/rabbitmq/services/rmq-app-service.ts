import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { RoutingKey, UserAppPermissions } from '../types';
import { ExchangeEnum } from '../../../configs';
import { amqpRequest } from '../helpers';

const MESSAGE_TIMEOUT = 10_000;

@Injectable()
export class RmqAppService {
	constructor(private readonly amqpConnection: AmqpConnection) {}

	async getApplications(): Promise<any> {
		return amqpRequest<UserAppPermissions>(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.GetApplications,
			timeout: MESSAGE_TIMEOUT,
		});
	}
}
