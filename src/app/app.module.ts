import { Module } from '@nestjs/common';
import { ApplicationModule, HookModule } from '../modules';

@Module({
	imports: [HookModule, ApplicationModule],
})
export class AppModule {}
