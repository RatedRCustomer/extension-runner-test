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
import { ApplicationRoutingKey } from '../enums';
import { RabbitMqExceptionFilter } from '../rabbitmq-exception.filter';

const queueOptions: QueueOptions = {
	messageTtl: 20_000,
	autoDelete: true,
	exclusive: true,
};

@Controller()
export class AppRuntimeController {
	constructor(private readonly appRunnerService: ApplicationService) {}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.RuntimeStart,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async startApplication(
		@RabbitPayload()
		message: ApplicationWithSchema,
	) {
		const { id, schema, name } = message;

		Logger.warn(`Start application ${name}(${id}) on schema "${schema}"`);

		const existApp = this.appRunnerService.getApplicationById(id, schema);

		if (existApp) await this.appRunnerService.reloadApplication(message);
		else await this.appRunnerService.runApplication(message);
	}

	@RabbitSubscribe({
		queueOptions,
		exchange: ExchangeEnum.Applications,
		routingKey: ApplicationRoutingKey.RuntimeStop,
	})
	@UseFilters(new RabbitMqExceptionFilter())
	async stopApplication(
		@RabbitPayload()
		message: Pick<ApplicationWithSchema, 'id' | 'schema'>,
	) {
		const { id, schema } = message;
		Logger.warn(`Stop application ${id} on schema "${schema}"`);

		return this.appRunnerService.stopApplication(id, schema);
	}
}
