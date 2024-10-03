import { Module } from '@nestjs/common';
import { ExtensionRunnerService, HookService } from './services';
import { DatabaseModule } from '../database';

@Module({
	imports: [DatabaseModule],
	providers: [ExtensionRunnerService, HookService],
	exports: [ExtensionRunnerService, HookService],
})
export class ExtensionRunnerModule {}
