import { Controller } from '@nestjs/common';
import {
	QueueOptions,
	RabbitPayload,
	RabbitSubscribe,
} from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum } from '../../../common/configs/types';
import { JobRunnerService } from '../../../common';
import { JobMessage } from '../../../common/modules/rabbit';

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
		exchange: ExchangeEnum.JobSchedule,
		routingKey: '',
	})
	private async scheduleJob(
		@RabbitPayload()
		message: JobMessage,
	) {
		this.jobRunnerService.scheduleJob(message);
	}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.JobUpdate,
		routingKey: '',
	})
	private async updateJob(
		@RabbitPayload()
		message: JobMessage,
	) {
		this.jobRunnerService.updateScheduledJob(message);
	}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.JobCancel,
		routingKey: '',
	})
	private async cancelJob(
		@RabbitPayload()
		jobId: number,
	) {
		this.jobRunnerService.cancelJob(jobId);
	}
}
