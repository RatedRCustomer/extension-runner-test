import { Module } from '@nestjs/common';
import { CacheService, RedisService, RedisLockService } from './services';
import { RedisModule } from '@nestjs-modules/ioredis';
import { redisConfig } from '../../configs';

@Module({
	imports: [
		RedisModule.forRoot({
			type: 'single',
			options: redisConfig,
		}),
	],
	providers: [CacheService, RedisService, RedisLockService],
	exports: [CacheService, RedisLockService],
})
export class CacheModule {}
