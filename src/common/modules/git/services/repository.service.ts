import { Injectable } from '@nestjs/common';
import { simpleGit } from 'simple-git';
import { join, resolve } from 'path';
import fs from 'fs';
import esbuild from 'esbuild';
import { dependencies, devDependencies } from '../../../../../package.json';
import { esbuildDecorators } from '@anatine/esbuild-decorators';
import { round } from 'lodash';
import { exec, execSync } from 'node:child_process';

const TSCONFIG_PATH = join(process.cwd(), 'tsconfig.json');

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

	async build(
		localDir: string,
	): Promise<{ path: string; time: number; size?: number }> {
		const mainAppDependencies = Object.keys(dependencies || {});
		const packageJson = JSON.parse(
			fs.readFileSync(join(localDir, 'package.json'), 'utf-8'),
		);
		const appDependencies = Object.keys(
			packageJson.dependencies || {},
		).filter((d) => !mainAppDependencies.includes(d));

		const external = [
			...mainAppDependencies,
			...appDependencies,
			...Object.keys(devDependencies || {}),
		];
		const outFile = join(localDir, 'dist/index.js');

		const start = performance.now();

		if (appDependencies.length)
			execSync(`pnpm install ${appDependencies}`, {
				stdio: 'inherit',
				timeout: 5000,
			});

		await new Promise<void>((resolve, reject) =>
			fs.copyFile(
				TSCONFIG_PATH,
				join(localDir, 'tsconfig.json'),
				(err) => {
					err ? reject(err) : resolve();
				},
			),
		);

		const data = await esbuild.build({
			entryPoints: [join(localDir, 'src/index.ts')],
			bundle: true,
			platform: 'node',
			format: 'cjs',
			outfile: outFile,
			external,
			plugins: [
				esbuildDecorators({
					tsconfig: 'tsconfig.json',
					cwd: localDir,
				}),
			],
			metafile: true,
			minify: true,
			tsconfig: TSCONFIG_PATH,
		});

		const outputs = data.metafile?.outputs;

		return {
			path: resolve(__dirname, outFile),
			time: round(performance.now() - start, 3),
			size: outputs ? Object.values(outputs)[0]?.bytes : undefined,
		};
	}
}
