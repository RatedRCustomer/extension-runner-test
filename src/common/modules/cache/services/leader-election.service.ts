import {
	Injectable,
	Logger,
	OnModuleDestroy,
	OnModuleInit,
} from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Redis } from 'ioredis';
import os from 'os';

const LEADER_KEY = 'cluster:leader:job-scheduler';
const LEADER_TTL_SECONDS = 30;
const LEADER_RENEWAL_INTERVAL_MS = 10_000;

@Injectable()
export class LeaderElectionService implements OnModuleInit, OnModuleDestroy {
	private readonly logger = new Logger(LeaderElectionService.name);
	private readonly podId: string;
	private isLeader = false;
	private renewalInterval: NodeJS.Timeout | null = null;
	private readonly listeners: Set<(isLeader: boolean) => void> = new Set();

	constructor(@InjectRedis() private readonly redis: Redis) {
		this.podId =
			process.env.POD_NAME || process.env.HOSTNAME || os.hostname();
		this.logger.log(`Pod ID: ${this.podId}`);
	}

	async onModuleInit(): Promise<void> {
		await this.tryBecomeLeader();
		this.startLeadershipLoop();
	}

	async onModuleDestroy(): Promise<void> {
		if (this.renewalInterval) {
			clearInterval(this.renewalInterval);
		}
		if (this.isLeader) {
			await this.releaseLeadership();
		}
	}

	/**
	 * Check if this pod is the current leader
	 */
	getIsLeader(): boolean {
		return this.isLeader;
	}

	/**
	 * Get the current pod ID
	 */
	getPodId(): string {
		return this.podId;
	}

	/**
	 * Register a listener to be notified when leadership status changes
	 */
	onLeadershipChange(callback: (isLeader: boolean) => void): () => void {
		this.listeners.add(callback);
		// Immediately notify of current state
		callback(this.isLeader);
		// Return unsubscribe function
		return () => this.listeners.delete(callback);
	}

	/**
	 * Try to become the leader using Redis SET NX
	 */
	private async tryBecomeLeader(): Promise<boolean> {
		try {
			// SET key value EX seconds NX - only sets if key doesn't exist
			const result = await this.redis.set(
				LEADER_KEY,
				this.podId,
				'EX',
				LEADER_TTL_SECONDS,
				'NX',
			);

			if (result === 'OK') {
				if (!this.isLeader) {
					this.logger.log(`This pod became the LEADER`);
					this.isLeader = true;
					this.notifyListeners();
				}
				return true;
			}

			// Check if we're already the leader
			const currentLeader = await this.redis.get(LEADER_KEY);
			if (currentLeader === this.podId) {
				// Renew our leadership
				await this.redis.expire(LEADER_KEY, LEADER_TTL_SECONDS);
				if (!this.isLeader) {
					this.logger.log(`This pod is still the LEADER`);
					this.isLeader = true;
					this.notifyListeners();
				}
				return true;
			}

			if (this.isLeader) {
				this.logger.warn(
					`Lost leadership to pod: ${currentLeader}`,
				);
				this.isLeader = false;
				this.notifyListeners();
			}

			return false;
		} catch (error) {
			this.logger.error(`Error in leader election: ${error.message}`);
			return false;
		}
	}

	/**
	 * Release leadership when shutting down
	 */
	private async releaseLeadership(): Promise<void> {
		try {
			// Only delete if we're the current leader
			const currentLeader = await this.redis.get(LEADER_KEY);
			if (currentLeader === this.podId) {
				await this.redis.del(LEADER_KEY);
				this.logger.log(`Released leadership`);
			}
		} catch (error) {
			this.logger.error(`Error releasing leadership: ${error.message}`);
		}
	}

	/**
	 * Start the background loop for leader election/renewal
	 */
	private startLeadershipLoop(): void {
		this.renewalInterval = setInterval(async () => {
			await this.tryBecomeLeader();
		}, LEADER_RENEWAL_INTERVAL_MS);
	}

	/**
	 * Notify all registered listeners of leadership change
	 */
	private notifyListeners(): void {
		this.listeners.forEach((listener) => {
			try {
				listener(this.isLeader);
			} catch (error) {
				this.logger.error(
					`Error in leadership listener: ${error.message}`,
				);
			}
		});
	}
}
