import { Injectable, Logger } from '@nestjs/common';
import { simpleGit } from 'simple-git';
import path, { join } from 'path';
import fs from 'fs';
import esbuild from 'esbuild';
import { dependencies, devDependencies } from '../../../../../package.json';
import { exec, execSync } from 'node:child_process';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { swcDir } = require('@swc/cli');

@Injectable()
export class RepositoryService {
	async cloneOrUpdateRepo(
		repoPath: string,
		localDir: string,
	): Promise<string> {
		const git = simpleGit();

		if (fs.existsSync(localDir)) {
			await git.cwd(localDir);
			await git.pull();
		} else {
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
		const swcrcPath = join(localDir, '.swcrc');

		const swcOptions = {
			jsc: {
				target: 'esnext',
				externalHelpers: true,
				parser: {
					syntax: 'typescript',
					decorators: true,
				},
				transform: {
					decoratorMetadata: true,
				},
			},
			module: {
				type: 'commonjs',
			},
			sourceMaps: true,
		};

		fs.writeFileSync(swcrcPath, JSON.stringify(swcOptions, null, 2));

		execSync(`pnpm swc 'src' -d 'dist'`, {
			cwd: localDir,
			stdio: 'ignore',
		});

		await esbuild.build({
			entryPoints: [join(localDir, 'dist/src/index.js')],
			bundle: true,
			platform: 'node',
			format: 'cjs',
			outfile: outFile,
			external,
			minify: true,
		});

		return path.resolve(__dirname, outFile);
	}
}
