import { Injectable } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Redis } from 'ioredis';
import { REDIS_KEY } from '../types';

@Injectable()
export class RedisService {
	constructor(@InjectRedis() private readonly redis: Redis) {}

	public hSet(key: REDIS_KEY, field: string, value: string): void {
		this.redis.hset(key, field, value);
	}

	public hGet(key: REDIS_KEY, field: string): Promise<string | null> {
		return this.redis.hget(key, field);
	}
}
