import { Module } from '@nestjs/common';
import {
	JobModule,
	ClientAppModule,
	RepositoryModule,
	RpcModule,
} from '../modules';
import { ApplicationModule } from '../modules/application/application.module';

@Module({
	imports: [
		RpcModule,
		RepositoryModule,
		ClientAppModule,
		JobModule,
		ApplicationModule,
	],
})
export class AppModule {}
