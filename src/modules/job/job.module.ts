import { Module } from '@nestjs/common';
import { AppRunnerModule } from '../../common';
import { JobController } from './controllers';

@Module({
	imports: [AppRunnerModule],
	controllers: [JobController],
})
export class JobModule {

}