import { Logger, Module } from '@nestjs/common';
import { AppController, JobController } from './controllers';
import { AppRunnerModule } from '../../common';

@Module({
	imports: [AppRunnerModule],
	controllers: [AppController, JobController],
})
export class ExtensionRunnerModule {}
