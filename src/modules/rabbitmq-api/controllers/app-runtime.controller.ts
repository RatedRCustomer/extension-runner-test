import { Controller, Logger, UseFilters } from '@nestjs/common';
import {
	QueueOptions,
	RabbitPayload,
	RabbitSubscribe,
} from '@golevelup/nestjs-rabbitmq';
import {
	ApplicationService,
	ApplicationWithSchema,
	ExchangeEnum,
} from '../../../common';
import { ApplicationRoutingKey, QueuesEnum } from '../enums';
import { RabbitMqExceptionFilter } from '../rabbitmq-exception.filter';
import os from 'os';

// Pod-specific queue suffix for HPA compatibility
// Each pod gets its own queue to receive broadcast messages
const podId = process.env.POD_NAME || process.env.HOSTNAME || os.hostname();

// Broadcast queue options - each pod has its own queue that auto-deletes when pod terminates
const broadcastQueueOptions: QueueOptions = {
	messageTtl: 20_000,
	autoDelete: true,
	exclusive: false, // Allow reconnection to the same queue
	durable: false, // Don't persist across broker restarts since pods are ephemeral
};

@Controller()
export class AppRuntimeController {
	private readonly logger = new Logger(AppRuntimeController.name);

	constructor(private readonly appRunnerService: ApplicationService) {
		this.logger.log(`Pod ID for RabbitMQ queues: ${podId}`);
	}

	/**
	 * Broadcast handler - each pod receives RuntimeStart messages to load applications.
	 * Pod-specific queue ensures all pods receive the message (fan-out pattern).
	 */
	@RabbitSubscribe({
		queue: `${QueuesEnum.RuntimeStart}.${podId}`,
		queueOptions: broadcastQueueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.RuntimeStart,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async startApplication(
		@RabbitPayload()
		message: ApplicationWithSchema,
	) {
		this.logger.log(
			`[${podId}] Received RuntimeStart for app: ${message.name}`,
		);
		await this.appRunnerService.runApplication(message);
	}

	/**
	 * Broadcast handler - each pod receives RuntimeStop messages to unload applications.
	 * Pod-specific queue ensures all pods receive the message (fan-out pattern).
	 */
	@RabbitSubscribe({
		queue: `${QueuesEnum.RuntimeStop}.${podId}`,
		queueOptions: broadcastQueueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.RuntimeStop,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async stopApplication(
		@RabbitPayload()
		message: Pick<ApplicationWithSchema, 'id' | 'schema'>,
	) {
		const { id, schema } = message;
		this.logger.warn(`[${podId}] Stop application ${id} on schema "${schema}"`);

		return this.appRunnerService.stopApplication(id, schema);
	}
}
