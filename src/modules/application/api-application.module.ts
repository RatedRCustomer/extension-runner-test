import { Module } from '@nestjs/common';
import {
	CustomRequestController,
	ApplicationController,
	EnvController,
	JobController,
} from './controllers';
import { ApplicationModule, DatabaseModule } from '../../common';

@Module({
	imports: [DatabaseModule, ApplicationModule],
	controllers: [
		CustomRequestController,
		ApplicationController,
		EnvController,
		JobController,
	],
})
export class ApiApplicationModule {}
