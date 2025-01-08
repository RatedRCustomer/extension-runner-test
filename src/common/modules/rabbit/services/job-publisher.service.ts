import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum } from '../../../configs/types';
import { JobMessage, JobProps, JobSchedulerType } from '../types';

@Injectable()
export class JobPublisherService {
	constructor(private readonly amqpConnection: AmqpConnection) {}

	public async scheduleJob(jobProps: JobProps): Promise<boolean> {
		const message: JobMessage = {
			type: JobSchedulerType.Schedule,
			data: jobProps,
		};

		return this.amqpConnection.publish(
			ExchangeEnum.JobScheduler,
			'',
			message,
		);
	}

	public async updateJob(jobProps: JobProps): Promise<boolean> {
		const message: JobMessage = {
			type: JobSchedulerType.Update,
			data: jobProps,
		};

		return this.amqpConnection.publish(
			ExchangeEnum.JobScheduler,
			'',
			message,
		);
	}

	public async cancelJob(jobId: number): Promise<boolean> {
		const message: JobMessage = {
			type: JobSchedulerType.Cancel,
			data: jobId,
		};

		return this.amqpConnection.publish(
			ExchangeEnum.JobScheduler,
			'',
			message,
		);
	}
}
