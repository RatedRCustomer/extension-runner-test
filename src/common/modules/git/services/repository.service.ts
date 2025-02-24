import { Injectable } from '@nestjs/common';
import { simpleGit } from 'simple-git';
import { round } from 'lodash';
import fs from 'fs';

@Injectable()
export class RepositoryService {
	/**
	 * @return Execution time
	 */
	async cloneOrUpdateRepo(
		repoPath: string,
		localDir: string,
	): Promise<number> {
		const start = performance.now();
		const git = simpleGit();

		if (fs.existsSync(localDir)) {
			await git.cwd(localDir);
			await git.pull();
		} else {
			await git.clone(repoPath, localDir);
		}

		return round(performance.now() - start, 3);
	}
}
