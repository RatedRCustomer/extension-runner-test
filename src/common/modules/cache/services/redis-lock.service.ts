import { Injectable, Logger } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Redis } from 'ioredis';
import Redlock from 'redlock';

@Injectable()
export class RedisLockService {
	private readonly redlock: Redlock;

	constructor(@InjectRedis() private readonly redis: Redis) {
		this.redlock = new Redlock([
			this.redis as unknown as Redlock.CompatibleRedisClient,
		]);
	}

	public async lock(
		lockName: string,
		milliseconds: number,
		callback: () => void | Promise<void>,
	): Promise<void> {
		try {
			await this.redlock.acquire(lockName, milliseconds);

			await callback();
		} catch (error) {
			if (!(error instanceof Redlock.LockError)) throw error;

			Logger.warn(`Job "${lockName}" is locked`, 'RedisLock');
		}
	}
}
