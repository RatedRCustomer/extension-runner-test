import { Module } from '@nestjs/common';
import {
	CustomRequestController,
	EnvController,
	JobController,
} from './controllers';
import { AppRunnerModule, DatabaseModule } from '../../common';

@Module({
	imports: [DatabaseModule, AppRunnerModule],
	controllers: [EnvController, CustomRequestController, JobController],
})
export class ApplicationModule {}
