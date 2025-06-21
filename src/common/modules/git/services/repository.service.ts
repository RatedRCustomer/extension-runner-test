import { BadRequestException, Injectable } from '@nestjs/common';
import { simpleGit, SimpleGit } from 'simple-git';
import { round } from 'lodash';
import fs from 'fs';

@Injectable()
export class RepositoryService {
	async cloneOrUpdateRepo(
		repoPath: string,
		localDir: string,
		branch?: string,
	): Promise<number> {
		const start = performance.now();
		const git = simpleGit();

		if (fs.existsSync(localDir)) {
			await git.cwd(localDir);
			await this.updateExistingRepo(git, branch);
		} else {
			await this.cloneRepo(git, repoPath, localDir, branch);
		}

		return round(performance.now() - start, 3);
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
		await git.reset(['--hard']);
		await git.clean('f', ['-d']);
		await git.checkout(branch);
		await git.pull('origin', branch);
	}

	private async checkoutRemoteBranch(git: SimpleGit, branch: string) {
		await git.reset(['--hard']);
		await git.clean('f', ['-d']);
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
