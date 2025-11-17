import { Module } from '@nestjs/common';
import {
	ApiApplicationModule,
	RabbitmqApiModule,
	HealthModule,
} from '../modules';
import { ApplicationModule } from '../common';
import { APP_GUARD } from '@nestjs/core';
import { TokenPayloadGuard } from './token-payload.guard';

@Module({
	imports: [
		ApiApplicationModule,
		RabbitmqApiModule,
		ApplicationModule,
		HealthModule,
	],
	providers: [
		{
			provide: APP_GUARD,
			useClass: TokenPayloadGuard,
		},
	],
})
export class AppModule {}
