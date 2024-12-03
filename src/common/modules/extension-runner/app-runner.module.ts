import { Module } from '@nestjs/common';
import { AppRunnerService, HookService } from './services';
import { DatabaseModule, JobService } from '../database';
import { GitModule } from '../git';
import { JobRunnerService } from './services/job-runner.service';

@Module({
	imports: [DatabaseModule, GitModule],
	providers: [AppRunnerService, HookService, JobRunnerService],
	exports: [AppRunnerService, HookService, JobRunnerService],
})
export class AppRunnerModule {}
