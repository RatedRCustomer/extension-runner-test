import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { JobMessage, JobSchedulerType } from '../types';
import { ExchangeEnum } from '../../../configs';
import { JobEntity } from '../../database';

@Injectable()
export class JobPublisherService {
	constructor(private readonly amqpConnection: AmqpConnection) {}

	public async scheduleJob(jobEntity: JobEntity): Promise<boolean> {
		const message: JobMessage = {
			type: JobSchedulerType.Schedule,
			data: jobEntity,
		};

		return this.amqpConnection.publish(
			ExchangeEnum.JobScheduler,
			'',
			message,
		);
	}

	public async updateJob(jobEntity: JobEntity): Promise<boolean> {
		const message: JobMessage = {
			type: JobSchedulerType.Update,
			data: jobEntity,
		};

		return this.amqpConnection.publish(
			ExchangeEnum.JobScheduler,
			'',
			message,
		);
	}

	public async cancelJob(jobEntity: JobEntity): Promise<boolean> {
		const message: JobMessage = {
			type: JobSchedulerType.Cancel,
			data: jobEntity,
		};

		return this.amqpConnection.publish(
			ExchangeEnum.JobScheduler,
			'',
			message,
		);
	}
}
