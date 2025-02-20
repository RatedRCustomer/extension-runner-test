import { Module } from '@nestjs/common';
import {
	WorkerThreadsService,
	ApplicationService,
	ControllersService,
	ExtensionsService,
	JobRunnerService,
} from './services';
import { DatabaseModule } from '../database';
import { RabbitMqModule } from '../rabbitmq';
import { GitModule } from '../git';

@Module({
	imports: [DatabaseModule, GitModule, RabbitMqModule],
	providers: [
		WorkerThreadsService,
		ApplicationService,
		ControllersService,
		ExtensionsService,
		JobRunnerService,
	],
	exports: [
		ApplicationService,
		ControllersService,
		ExtensionsService,
		JobRunnerService,
	],
})
export class ApplicationModule {}
