import { Module } from '@nestjs/common';
import {
	AppController,
	CustomRequestController,
	EnvController,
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
		AppController,
		EnvController,
		// JobController,
	],
})
export class ApiApplicationModule {}
