import { Module } from '@nestjs/common';
import { RepositoryModule, RpcModule } from '../modules';

@Module({
	imports: [RpcModule, RepositoryModule],
})
export class AppModule {}
