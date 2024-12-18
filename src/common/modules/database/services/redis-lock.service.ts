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

	/**
	 * @param lockName
	 * @param timeout
	 * @param fn - function to execute if lock is released
	 */
	public async lock(
		lockName: string,
		timeout: number,
		fn: () => void,
	): Promise<void> {
		try {
			await this.redlock.acquire([lockName], timeout);
			fn();
		} catch (error) {
			if (error instanceof Redlock.LockError) {
				Logger.warn(`Job "${lockName}" is locked`, 'RedisLock');
			} else {
				throw error;
			}
		}
	}
}
