import { Injectable } from '@nestjs/common';
import { simpleGit, SimpleGitOptions } from 'simple-git';
import { round } from 'lodash';
import fs from 'fs';

/**
 * Service for managing repository operations such as cloning or updating a repository.
 */
@Injectable()
export class RepositoryService {
	/**
	 * Clones or updates a repository based on the provided parameters. If the local directory exists, it pulls the latest changes from the specified branch. Otherwise, it clones the repository into the local directory.
	 *
	 * @param {string} repoPath - The URL or path of the repository to clone or update.
	 * @param {string} localDir - The local directory where the repository will be cloned or updated.
	 * @param {string} [branch] - The branch to be cloned or updated. Defaults to the repository's default branch if not provided.
	 * @return {Promise<number>} The time taken to complete the operation, measured in milliseconds, rounded to three decimal places.
	 */
	async cloneOrUpdateRepo(
		repoPath: string,
		localDir: string,
		branch?: string,
	): Promise<number> {
		const start = performance.now();

		const gitOptions: Partial<SimpleGitOptions> = {};
		const git = simpleGit(gitOptions);

		// Перевірка існування каталогу
		if (fs.existsSync(localDir)) {
			await git.cwd(localDir);
			if (branch) await git.checkout(branch);
			await git.pull('origin', branch);
		} else {
			const cloneOptions = branch
				? [`--branch`, branch, `--single-branch`]
				: [];
			await git.clone(repoPath, localDir, cloneOptions);
		}

		return round(performance.now() - start, 3);
	}
}
