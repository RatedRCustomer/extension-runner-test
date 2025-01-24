import { Module } from '@nestjs/common';
import { ApplicationModule, ApplicationRabbitModule } from '../modules';

@Module({
	imports: [ApplicationModule, ApplicationRabbitModule],
})
export class AppModule {}
