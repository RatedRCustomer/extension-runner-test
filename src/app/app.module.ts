import { Module } from '@nestjs/common';
import { ApiApplicationModule, ApplicationRabbitModule } from '../modules';
import { ApplicationModule } from '../common';

@Module({
	imports: [ApiApplicationModule, ApplicationRabbitModule, ApplicationModule],
})
export class AppModule {}
