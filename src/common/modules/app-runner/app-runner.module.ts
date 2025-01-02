import { Module } from '@nestjs/common';
import {
	AppRunnerService,
	ControllersService,
	ExtensionsService,
	JobRunnerService,
} from './services';
import { DatabaseModule } from '../database';
import { GitModule } from '../git';

@Module({
	imports: [DatabaseModule, GitModule],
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
