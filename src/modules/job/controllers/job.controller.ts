import { Controller } from '@nestjs/common';
import {
	QueueOptions,
	RabbitPayload,
	RabbitSubscribe,
} from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum } from '../../../common/configs/types';
import { JobRunnerService } from '../../../common';
import { JobMessage, JobSchedulerType } from '../../../common/modules/rabbit';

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
	})
	private async scheduleJob(
		@RabbitPayload()
		message: JobMessage,
	) {
		switch (message.type) {
			case JobSchedulerType.Schedule:
				this.jobRunnerService.scheduleJob(message.data);
				break;
			case JobSchedulerType.Update:
				this.jobRunnerService.updateScheduledJob(message.data);
				break;
			case JobSchedulerType.Cancel:
				this.jobRunnerService.cancelJob(message.data);
		}
	}
}
