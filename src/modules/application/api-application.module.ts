import { Module } from '@nestjs/common';
import {
	CustomRequestController,
	EnvController,
	JobController,
	AppController,
} from './controllers';
import { ApplicationModule, DatabaseModule } from '../../common';

@Module({
	imports: [DatabaseModule, ApplicationModule],
	controllers: [
		CustomRequestController,
		AppController,
		EnvController,
		// JobController,
	],
})
export class ApiApplicationModule {}
