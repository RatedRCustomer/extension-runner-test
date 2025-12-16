import { Global, Module } from '@nestjs/common';
import {
	CacheService,
	RedisService,
	RedisLockService,
	LeaderElectionService,
} from './services';
import { RedisModule } from '@nestjs-modules/ioredis';
import { redisConfig } from '../../configs';

@Global()
@Module({
	imports: [
		RedisModule.forRoot({
			type: 'single',
			options: redisConfig,
		}),
	],
	providers: [CacheService, RedisService, RedisLockService, LeaderElectionService],
	exports: [CacheService, RedisLockService, LeaderElectionService],
})
export class CacheModule {}
