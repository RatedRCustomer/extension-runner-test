import { Module } from '@nestjs/common';
import {
	JobModule,
	ClientAppModule,
	RepositoryModule,
	RpcModule,
} from '../modules';

@Module({
	imports: [RpcModule, RepositoryModule, ClientAppModule, JobModule],
})
export class AppModule {}
