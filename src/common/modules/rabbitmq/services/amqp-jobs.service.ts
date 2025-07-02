import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { JobMessage, JobSchedulerType } from '../types';
import { ExchangeEnum } from '../../../configs';
import { JobEntity } from '../../database';

@Injectable()
export class AmqpJobsService {
	constructor(private readonly amqpConnection: AmqpConnection) {}

	async scheduleJob(jobProps: JobEntity): Promise<boolean> {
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

	async updateJob(jobProps: JobEntity): Promise<boolean> {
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

	async cancelJob(jobId: number): Promise<boolean> {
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
