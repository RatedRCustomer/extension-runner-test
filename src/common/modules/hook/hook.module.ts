import { Module } from '@nestjs/common';
import { HookService } from './services';

@Module({
	providers: [HookService],
	exports: [HookService],
})
export class HookModule {}
