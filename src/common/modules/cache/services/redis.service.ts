import { Injectable } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Redis, RedisKey } from 'ioredis';

@Injectable()
export class RedisService {
	constructor(@InjectRedis() private readonly redis: Redis) {}

	public set(
		key: RedisKey,
		value: any,
		milliseconds?: number,
	): Promise<'OK'> {
		const serializedValue = JSON.stringify(value);

		return milliseconds
			? this.redis.set(key, serializedValue, 'PX', milliseconds)
			: this.redis.set(key, serializedValue);
	}

	async get<Data>(key: RedisKey): Promise<Data | null> {
		const serializedValue = await this.redis.get(key);

		return serializedValue ? JSON.parse(serializedValue) : null;
	}
}
