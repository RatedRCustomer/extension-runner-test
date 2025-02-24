import { Module } from '@nestjs/common';
import { JobController, HookController } from './controllers';
import { ApplicationModule } from '../../common';

@Module({
	imports: [ApplicationModule],
	controllers: [JobController, HookController],
})
export class ApplicationRabbitModule {}
