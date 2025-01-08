import { Module } from '@nestjs/common';
import { JobController } from './controllers';
import { AppRunnerModule } from '../../common';

@Module({
	imports: [AppRunnerModule],
	controllers: [JobController],
})
export class JobModule {}
