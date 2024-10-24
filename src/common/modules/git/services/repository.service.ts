import { Injectable } from '@nestjs/common';
import { SimpleGit, simpleGit } from 'simple-git';
import path, { join } from 'path';
import fs from 'fs';
import esbuild from 'esbuild';
import { dependencies, devDependencies } from '../../../../../package.json';

@Injectable()
export class RepositoryService {
	async cloneOrUpdateRepo(
		repoPath: string,
		localDir: string,
	): Promise<string> {
		if (fs.existsSync(localDir)) {
			const git = simpleGit(repoPath);

			await git.cwd(localDir);
			await git.pull();
		} else {
			const git = simpleGit();
			await git.clone(repoPath, localDir);
		}

		return this.buildRepo(localDir);
	}

	private async buildRepo(localDir: string): Promise<string> {
		const external = [
			...Object.keys(dependencies || {}),
			...Object.keys(devDependencies || {}),
		];
		const outFile = join(localDir, 'dist/index.js');

		await esbuild.build({
			entryPoints: [join(localDir, 'src/index.ts')],
			bundle: true,
			platform: 'node',
			outfile: outFile,
			external,
			format: 'cjs',
		});

		return path.resolve(__dirname, outFile);
	}
}
