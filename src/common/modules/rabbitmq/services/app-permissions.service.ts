import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum } from '../../../configs';
import { IAccountPayload } from '@suppa/proto-definitions';
import { UserAppPermissions } from '../types';

const MESSAGE_TIMEOUT = 10_000;

@Injectable()
export class AppPermissionsService {
	constructor(private readonly amqpConnection: AmqpConnection) {}

	async getUserAppPermissions(
		tokenPayload: IAccountPayload,
	): Promise<UserAppPermissions> {
		return this.amqpConnection.request<UserAppPermissions>({
			exchange: ExchangeEnum.App,
			routingKey: 'permissions',
			timeout: MESSAGE_TIMEOUT,
			payload: tokenPayload,
		});
	}
}
