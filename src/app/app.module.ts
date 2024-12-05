import { Module } from '@nestjs/common';
import { JobModule, RepositoryModule, RpcModule } from '../modules';

@Module({
	imports: [RpcModule, RepositoryModule, JobModule],
})
export class AppModule {}
