import { Module } from '@nestjs/common';
import {
	CustomRequestController,
	ApplicationController,
	EnvController,
	JobController,
} from './controllers';
import {
	ApplicationModule,
	DatabaseModule,
	RabbitMqModule,
} from '../../common';

@Module({
	imports: [DatabaseModule, ApplicationModule, RabbitMqModule],
	controllers: [
		CustomRequestController,
		ApplicationController,
		EnvController,
		JobController,
	],
})
export class ApiApplicationModule {}
