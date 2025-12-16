import { Injectable, Logger } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Redis } from 'ioredis';
import Redlock from 'redlock';

@Injectable()
export class RedisLockService {
	private readonly redlock: Redlock;
	private readonly logger = new Logger(RedisLockService.name);

	constructor(@InjectRedis() private readonly redis: Redis) {
		this.redlock = new Redlock(
			[this.redis as unknown as Redlock.CompatibleRedisClient],
			{
				retryCount: 0, // Don't retry by default (caller can use lockWithRetry)
			},
		);
	}

	/**
	 * Try to acquire lock and execute callback. If lock is already held, skip execution.
	 * Used for jobs where duplicate execution should be prevented.
	 */
	public async lock(
		lockName: string,
		milliseconds: number,
		callback: () => void | Promise<void>,
	): Promise<void> {
		let lock: Redlock.Lock | null = null;
		try {
			lock = await this.redlock.acquire([lockName], milliseconds);
			await callback();
		} catch (error) {
			if (!(error instanceof Redlock.LockError)) throw error;
			this.logger.warn(`Resource "${lockName}" is locked, skipping`);
		} finally {
			if (lock) {
				try {
					await lock.release();
				} catch {
					// Lock may have expired, ignore
				}
			}
		}
	}

	/**
	 * Acquire lock with retry and execute callback, returning the result.
	 * Waits for lock if it's held by another process.
	 * Used for git operations where we need to wait for previous operation to complete.
	 */
	public async lockWithRetry<T>(
		lockName: string,
		milliseconds: number,
		callback: () => T | Promise<T>,
		retryCount = 10,
		retryDelay = 500,
	): Promise<T> {
		const retryingRedlock = new Redlock(
			[this.redis as unknown as Redlock.CompatibleRedisClient],
			{
				retryCount,
				retryDelay,
				retryJitter: 200,
			},
		);

		let lock: Redlock.Lock | null = null;
		try {
			this.logger.debug(`Acquiring lock: ${lockName}`);
			lock = await retryingRedlock.acquire([lockName], milliseconds);
			this.logger.debug(`Lock acquired: ${lockName}`);

			const result = await callback();
			return result;
		} finally {
			if (lock) {
				try {
					await lock.release();
					this.logger.debug(`Lock released: ${lockName}`);
				} catch {
					// Lock may have expired, ignore
				}
			}
		}
	}
}
