import { Controller, UseFilters } from '@nestjs/common';
import {
	QueueOptions,
	RabbitPayload,
	RabbitSubscribe,
} from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum, JobRunnerService, JobWithSchema } from '../../../common';
import { StopJobDto } from '../dto';
import { ApplicationRoutingKey, QueuesEnum } from '../enums';
import { RabbitMqExceptionFilter } from '../rabbitmq-exception.filter';

const queueOptions: QueueOptions = {
	messageTtl: 20_000,
	exclusive: true,
	autoDelete: true,
};

@Controller()
export class AppJobController {
	constructor(private readonly jobRunnerService: JobRunnerService) {}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.JobSchedule,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async scheduleJob(
		@RabbitPayload()
		message: JobWithSchema,
	) {
		this.jobRunnerService.scheduleJob(message);
	}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.JobUpdate,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async updateJob(
		@RabbitPayload()
		message: JobWithSchema,
	) {
		this.jobRunnerService.updateScheduledJob(message);
	}

	@RabbitSubscribe({
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.JobRun,
		queue: QueuesEnum.JobRun,
		queueOptions: { messageTtl: 20_000, durable: true },
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async runJob(
		@RabbitPayload()
		message: JobWithSchema,
	) {
		await this.jobRunnerService.runJob(message);
	}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.JobStop,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async stopJob(
		@RabbitPayload()
		message: StopJobDto,
	) {
		const { jobId, schema } = message;

		this.jobRunnerService.stopJob(jobId, schema);
	}
}
