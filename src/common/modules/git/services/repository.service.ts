import { Injectable } from '@nestjs/common';
import { simpleGit } from 'simple-git';
import { join, resolve } from 'path';
import fs from 'fs';
import esbuild from 'esbuild';
import { esbuildDecorators } from '@anatine/esbuild-decorators';
import { round } from 'lodash';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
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

	async build(localDir: string): Promise<{
		path: string;
		downloadDependenciesTime: number;
		buildTime: number;
		size?: number;
	}> {
		const projectPackageJson = (
			await import(join(localDir, 'package.json'), {
				assert: { type: 'json' },
			})
		).default;
		const projectDependencies = Object.keys(
			projectPackageJson.dependencies || {},
		);

		const external = [
			...projectDependencies,
			...Object.keys(projectPackageJson.devDependencies || {}),
		];

		const outFile = join(localDir, 'dist/index.js');

		const startDownloadDependencies = performance.now();

		await this.downloadNpmPackages(projectDependencies);

		const endDownloadDependencies = performance.now();

		const startBuild = performance.now();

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
			downloadDependenciesTime: round(
				endDownloadDependencies - startDownloadDependencies,
				3,
			),
			buildTime: round(performance.now() - startBuild, 3),
			size: outputs ? Object.values(outputs)[0]?.bytes : undefined,
		};
	}

	async downloadNpmPackages(packages: string[]): Promise<void> {
		try {
			const { stdout, stderr } = await execAsync(
				`pnpm add ${packages.join(' ')}`,
			);
			console.log('Вывод команды:', stdout);
			if (stderr) {
				console.error('Ошибки:', stderr);
			}
		} catch (error) {
			console.error('Ошибка при выполнении pnpm install:', error);
			throw error;
		}
	}
}
