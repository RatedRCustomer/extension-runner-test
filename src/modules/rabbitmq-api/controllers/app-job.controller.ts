import { Controller, Logger, UseFilters } from '@nestjs/common';
import {
	QueueOptions,
	RabbitPayload,
	RabbitSubscribe,
} from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum, JobRunnerService, JobWithSchema } from '../../../common';
import { StopJobDto } from '../dto';
import { ApplicationRoutingKey, QueuesEnum } from '../enums';
import { RabbitMqExceptionFilter } from '../rabbitmq-exception.filter';
import os from 'os';

// Pod-specific queue suffix for HPA compatibility
const podId = process.env.POD_NAME || process.env.HOSTNAME || os.hostname();

// Broadcast queue options - each pod receives schedule/update/stop messages
const broadcastQueueOptions: QueueOptions = {
	messageTtl: 20_000,
	autoDelete: true,
	exclusive: false,
	durable: false,
};

// Shared queue options - only one pod processes each job run (load balancing)
const sharedQueueOptions: QueueOptions = {
	messageTtl: 20_000,
	durable: true,
};

@Controller()
export class AppJobController {
	private readonly logger = new Logger(AppJobController.name);

	constructor(private readonly jobRunnerService: JobRunnerService) {
		this.logger.log(`Pod ID for RabbitMQ queues: ${podId}`);
	}

	/**
	 * Broadcast handler - each pod receives JobSchedule messages to schedule jobs locally.
	 * All pods need to know about scheduled jobs for leader election purposes.
	 */
	@RabbitSubscribe({
		queue: `${QueuesEnum.JobSchedule}.${podId}`,
		queueOptions: broadcastQueueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.JobSchedule,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async scheduleJob(
		@RabbitPayload()
		message: JobWithSchema,
	) {
		this.logger.log(`[${podId}] Received JobSchedule for job: ${message.name}`);
		this.jobRunnerService.scheduleJob(message);
	}

	/**
	 * Broadcast handler - each pod receives JobUpdate messages to update local job schedules.
	 */
	@RabbitSubscribe({
		queue: `${QueuesEnum.JobUpdate}.${podId}`,
		queueOptions: broadcastQueueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.JobUpdate,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async updateJob(
		@RabbitPayload()
		message: JobWithSchema,
	) {
		this.logger.log(`[${podId}] Received JobUpdate for job: ${message.name}`);
		this.jobRunnerService.updateScheduledJob(message);
	}

	/**
	 * Shared queue handler - only ONE pod processes each JobRun message (load balancing).
	 * This is intentionally NOT broadcast - we want competing consumers.
	 */
	@RabbitSubscribe({
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.JobRun,
		queue: QueuesEnum.JobRun,
		queueOptions: sharedQueueOptions,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async runJob(
		@RabbitPayload()
		message: JobWithSchema,
	) {
		this.logger.log(`[${podId}] Processing JobRun for job: ${message.name}`);
		await this.jobRunnerService.runJob(message);
	}

	/**
	 * Broadcast handler - each pod receives JobStop messages to cancel local job schedules.
	 */
	@RabbitSubscribe({
		queue: `${QueuesEnum.JobStop}.${podId}`,
		queueOptions: broadcastQueueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.JobStop,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async stopJob(
		@RabbitPayload()
		message: StopJobDto,
	) {
		const { jobId, schema } = message;
		this.logger.log(`[${podId}] Received JobStop for job: ${jobId}`);
		this.jobRunnerService.stopJob(jobId, schema);
	}
}
