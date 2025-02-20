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
		// EnvController,
		CustomRequestController,
		// JobController,
		// AppController,
	],
})
export class ApiApplicationModule {}
