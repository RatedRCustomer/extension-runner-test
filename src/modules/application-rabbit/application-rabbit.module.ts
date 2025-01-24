import { Module } from '@nestjs/common';
import { JobController, HookController } from './controllers';
import { AppRunnerModule } from '../../common';

@Module({
	imports: [AppRunnerModule],
	controllers: [JobController, HookController],
})
export class ApplicationRabbitModule {}
