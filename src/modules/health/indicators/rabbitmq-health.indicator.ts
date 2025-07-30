import { Injectable } from '@nestjs/common';
import {
	HealthIndicator,
	HealthIndicatorResult,
	HealthCheckError,
} from '@nestjs/terminus';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';

@Injectable()
export class RabbitMQHealthIndicator extends HealthIndicator {
	constructor(private readonly amqpConnection: AmqpConnection) {
		super();
	}

	async isHealthy(key = 'rabbitmq'): Promise<HealthIndicatorResult> {
		try {
			const isConnected =
				!!this.amqpConnection.managedConnection?.connection;

			if (!isConnected) {
				throw new Error('Not connected to RabbitMQ');
			}

			return this.getStatus(key, true);
		} catch (err) {
			throw new HealthCheckError(
				'RabbitMQ health check failed',
				this.getStatus(key, false, { message: err.message }),
			);
		}
	}
}
