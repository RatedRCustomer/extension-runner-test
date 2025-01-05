import { Module } from '@nestjs/common';
import { RepositoryModule, ApplicationModule, RpcModule } from '../modules';

@Module({
	imports: [RpcModule, RepositoryModule, ApplicationModule],
})
export class AppModule {}
