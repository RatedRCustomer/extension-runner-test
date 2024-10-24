import { Module } from '@nestjs/common';
import { AppRunnerService, HookService } from './services';
import { DatabaseModule } from '../database';
import { GitModule } from '../git';

@Module({
	imports: [DatabaseModule, GitModule],
	providers: [AppRunnerService, HookService],
	exports: [AppRunnerService, HookService],
})
export class AppRunnerModule {}
