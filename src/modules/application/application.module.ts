import { Logger, Module } from '@nestjs/common';
import {
	CustomRequestController,
	EnvController,
	JobController,
	AppController,
} from './controllers';
import { AppRunnerModule, DatabaseModule } from '../../common';

@Module({
	imports: [DatabaseModule, AppRunnerModule],
	controllers: [
		EnvController,
		CustomRequestController,
		JobController,
		AppController,
	],
})
export class ApplicationModule {}
