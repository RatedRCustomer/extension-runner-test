import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum } from '../../../configs/types';
import { JobMessage } from '../types';

@Injectable()
export class JobPublisherService {
	constructor(private readonly amqpConnection: AmqpConnection) {}

	public async scheduleJob(message: JobMessage): Promise<boolean> {
		return this.amqpConnection.publish(
			ExchangeEnum.JobSchedule,
			'',
			message,
		);
	}

	public async updateJob(message: JobMessage): Promise<boolean> {
		return this.amqpConnection.publish(ExchangeEnum.JobUpdate, '', message);
	}

	public async cancelJob(jobId: number): Promise<boolean> {
		return this.amqpConnection.publish(ExchangeEnum.JobCancel, '', jobId);
	}
}
