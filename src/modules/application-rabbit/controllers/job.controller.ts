import { Controller, Logger, UseFilters } from '@nestjs/common';
import {
	QueueOptions,
	RabbitPayload,
	RabbitSubscribe,
} from '@golevelup/nestjs-rabbitmq';
import {
	ExchangeEnum,
	JobRunnerService,
	JobMessage,
	JobSchedulerType,
} from '../../../common';
import { Channel, Message } from 'amqplib';

const queueOptions: QueueOptions = {
	messageTtl: 10000,
	durable: false,
	exclusive: true,
	autoDelete: true,
};

@Controller()
export class JobController {
	constructor(private readonly jobRunnerService: JobRunnerService) {}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.JobScheduler,
		routingKey: '',
		errorHandler: (channel: Channel, msg: Message, error: any) => {
			Logger.error(error);
		},
	})
	async scheduleJob(
		@RabbitPayload()
		message: JobMessage,
	) {
		switch (message.type) {
			case JobSchedulerType.Schedule:
				await this.jobRunnerService.scheduleJob(message.data);
				break;
			case JobSchedulerType.Update:
				await this.jobRunnerService.updateScheduledJob(message.data);
				break;
			case JobSchedulerType.Cancel:
				await this.jobRunnerService.cancelJob(message.data);
				break;
			default:
		}
	}
}
