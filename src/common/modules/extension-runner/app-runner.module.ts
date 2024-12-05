import { Module } from '@nestjs/common';
import { AppRunnerService, HookService, JobRunnerService } from './services';
import { DatabaseModule } from '../database';
import { GitModule } from '../git';

@Module({
	imports: [DatabaseModule, GitModule],
	providers: [AppRunnerService, HookService, JobRunnerService],
	exports: [AppRunnerService, HookService, JobRunnerService],
})
export class AppRunnerModule {}
