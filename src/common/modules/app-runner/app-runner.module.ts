import { Module } from '@nestjs/common';
import {
	AppRunnerService,
	ControllersService,
	ExtensionsService,
	JobRunnerService,
} from './services';
import { DatabaseModule } from '../database';
import { GitModule } from '../git';
import { RabbitMqModule } from '../rabbitmq';

@Module({
	imports: [DatabaseModule, GitModule, RabbitMqModule],
	providers: [
		AppRunnerService,
		ExtensionsService,
		JobRunnerService,
		ControllersService,
	],
	exports: [
		AppRunnerService,
		ExtensionsService,
		JobRunnerService,
		ControllersService,
	],
})
export class AppRunnerModule {}
