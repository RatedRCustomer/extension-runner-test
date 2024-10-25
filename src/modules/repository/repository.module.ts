import { Module } from '@nestjs/common';
import { RepositoryController } from './controllers';
import { AppRunnerModule } from '../../common';

@Module({
	imports: [AppRunnerModule],
	controllers: [RepositoryController],
})
export class RepositoryModule {}
