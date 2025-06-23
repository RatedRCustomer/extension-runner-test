import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { RedisService } from './redis.service';
import { RedisKey } from 'ioredis';

const DEFAULT_CACHE_TTL = 5_000;

@Injectable()
export class CacheService {
	constructor(private readonly redisService: RedisService) {}

	async get<Data>(key: RedisKey): Promise<Data | null> {
		return this.redisService.get(key);
	}

	async getByData<Data>(data: any): Promise<Data | null> {
		const hash = this.getHashKey(data);

		return this.redisService.get(hash);
	}

	async set<Data>(
		key: RedisKey,
		data: Data,
		milliseconds: number = DEFAULT_CACHE_TTL,
	): Promise<'OK'> {
		return this.redisService.set(key, data, milliseconds);
	}

	getHashKey(data: any) {
		return createHash('sha256').update(JSON.stringify(data)).digest('hex');
	}
}
