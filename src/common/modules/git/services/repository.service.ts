import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { simpleGit, SimpleGit } from 'simple-git';
import { round } from 'lodash';
import fs from 'fs';
import path from 'path';
import { RedisLockService } from '../../cache';

// Lock timeout for git operations (2 minutes)
const GIT_LOCK_TIMEOUT_MS = 120_000;
// Prefix for git lock keys
const GIT_LOCK_PREFIX = 'git:repo:';

@Injectable()
export class RepositoryService {
	private readonly logger = new Logger(RepositoryService.name);

	constructor(private readonly lockService: RedisLockService) {}

	/**
	 * Clone or update a git repository with distributed locking.
	 * Multiple pods trying to clone/update the same repo will wait for each other.
	 */
	async cloneOrUpdateRepo(
		repoPath: string,
		localDir: string,
		branch?: string,
	): Promise<number> {
		// Create a lock key based on the local directory path
		const lockKey = `${GIT_LOCK_PREFIX}${this.sanitizeLockKey(localDir)}`;

		this.logger.log(
			`Attempting to clone/update repo to ${localDir} (branch: ${branch || 'default'})`,
		);

		return this.lockService.lockWithRetry(
			lockKey,
			GIT_LOCK_TIMEOUT_MS,
			async () => {
				const start = performance.now();
				const git = simpleGit();

				if (fs.existsSync(localDir)) {
					this.logger.debug(`Repository exists at ${localDir}, updating...`);
					await git.cwd(localDir);
					await this.updateExistingRepo(git, branch);
				} else {
					this.logger.debug(
						`Repository not found at ${localDir}, cloning...`,
					);
					// Ensure parent directory exists
					const parentDir = path.dirname(localDir);
					if (!fs.existsSync(parentDir)) {
						fs.mkdirSync(parentDir, { recursive: true });
					}
					await this.cloneRepo(git, repoPath, localDir, branch);
				}

				const duration = round(performance.now() - start, 3);
				this.logger.log(`Repository operation completed in ${duration}ms`);
				return duration;
			},
		);
	}

	/**
	 * Sanitize path for use as Redis lock key
	 */
	private sanitizeLockKey(localDir: string): string {
		return localDir.replace(/[^a-zA-Z0-9_-]/g, '_');
	}

	private async updateExistingRepo(git: SimpleGit, branch?: string) {
		await git.fetch(['--all']);
		const localBranches = await git.branchLocal();
		const remoteBranches = await git.branch(['-r']);

		const currentBranch = localBranches.current;

		await this.handleBranchChange(
			git,
			branch || currentBranch,
			currentBranch,
			localBranches.all,
			remoteBranches.all,
		);
	}

	private async handleBranchChange(
		git: SimpleGit,
		branch: string,
		currentBranch: string,
		localBranches: string[],
		remoteBranches: string[],
	) {
		await git.reset(['--hard']);
		await git.clean('f', ['-d']);

		if (currentBranch === branch) {
			await git.pull('origin', branch);
		} else if (localBranches.includes(branch)) {
			await this.checkoutLocalBranch(git, branch);
		} else if (remoteBranches.includes(`origin/${branch}`)) {
			await this.checkoutRemoteBranch(git, branch);
		} else {
			throw new BadRequestException(
				`Remote branch origin/${branch} not found: ${remoteBranches.join(', ')}`,
			);
		}
	}

	private async checkoutLocalBranch(git: SimpleGit, branch: string) {
		await git.checkout(branch);
		await git.pull('origin', branch);
	}

	private async checkoutRemoteBranch(git: SimpleGit, branch: string) {
		await git.checkout(['-B', branch, `origin/${branch}`]);
	}

	private async cloneRepo(
		git: SimpleGit,
		repoPath: string,
		localDir: string,
		branch?: string,
	) {
		const cloneOptions = branch ? [`--branch`, branch] : [];
		await git.clone(repoPath, localDir, cloneOptions);
	}
}
