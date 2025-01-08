import { Module } from '@nestjs/common';
import { ApplicationModule, HookModule, JobModule } from '../modules';

@Module({
	imports: [HookModule, ApplicationModule, JobModule],
})
export class AppModule {}
