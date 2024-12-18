import { Injectable } from '@nestjs/common';
import { simpleGit } from 'simple-git';
import { join, resolve } from 'path';
import fs from 'fs';
import esbuild from 'esbuild';
import { dependencies, devDependencies } from '../../../../../package.json';
import { esbuildDecorators } from '@anatine/esbuild-decorators';
import { round } from 'lodash';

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
		const external = [
			...Object.keys(dependencies || {}),
			...Object.keys(devDependencies || {}),
		];
		const outFile = join(localDir, 'dist/index.js');
		// const swcrcPath = join(localDir, '.swcrc');
		//
		// const swcOptions = {
		// 	jsc: {
		// 		target: 'esnext',
		// 		externalHelpers: true,
		// 		parser: {
		// 			syntax: 'typescript',
		// 			decorators: true,
		// 		},
		// 		transform: {
		// 			decoratorMetadata: true,
		// 		},
		// 	},
		// 	module: {
		// 		type: 'commonjs',
		// 	},
		// 	sourceMaps: true,
		// };
		//
		// fs.writeFileSync(swcrcPath, JSON.stringify(swcOptions, null, 2));

		// spawnSync('npx', ['swc', 'src', '-d', 'dist'], {
		// 	stdio: 'inherit',
		// 	cwd: localDir,
		// });

		const start = performance.now();

		const data = await esbuild.build({
			entryPoints: [join(localDir, 'src/index.ts')],
			bundle: true,
			platform: 'node',
			format: 'cjs',
			outfile: outFile,
			external,
			plugins: [
				esbuildDecorators({
					tsconfig: TSCONFIG_PATH,
					cwd: process.cwd(),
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
