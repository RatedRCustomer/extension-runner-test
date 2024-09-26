import { Module } from '@nestjs/common';
import { ExtensionRunnerService } from './services';

@Module({
	providers: [ExtensionRunnerService],
	exports: [ExtensionRunnerService],
})
export class ExtensionRunnerModule {}
