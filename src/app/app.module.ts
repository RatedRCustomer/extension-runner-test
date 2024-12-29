import { Module } from '@nestjs/common';
import {
	JobModule,
	ClientAppModule,
	RepositoryModule,
	RpcModule,
	ExtensionRunnerModule,
} from '../modules';

@Module({
	imports: [
		RpcModule,
		RepositoryModule,
		ClientAppModule,
		JobModule,
		ExtensionRunnerModule,
	],
})
export class AppModule {}
