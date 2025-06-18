import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { esbuildDecorators } from '@anatine/esbuild-decorators';
import { exec } from 'child_process';
import { promisify } from 'util';
import { round } from 'lodash';
import esbuild from 'esbuild';
import path from 'path';

const execAsync = promisify(exec);
const TSCONFIG_PATH = path.join(process.cwd(), 'tsconfig.json');

@Injectable()
export class BuilderService {
	async build(localDir: string): Promise<{
		path: string;
		downloadDependenciesTime: number;
		buildTime: number;
		size?: number;
	}> {
		const packageJsonPath = path.join(localDir, 'package.json');
		const sourceFile = path.join(localDir, 'src/index.ts');
		const outFile = path.join(localDir, 'dist/index.js');

		const projectPackageJson = await this.getPackageJson(packageJsonPath);

		const projectDependencies = Object.keys(
			projectPackageJson.dependencies || {},
		);
		const externalDependencies = [
			...projectDependencies,
			...Object.keys(projectPackageJson.devDependencies || {}),
		];

		const startDownloadDependencies = performance.now();

		await this.downloadPackages(localDir, projectDependencies);

		const endDownloadDependencies = performance.now();

		const startBuild = performance.now();

		const data = await esbuild.build({
			entryPoints: [sourceFile],
			bundle: true,
			platform: 'node',
			format: 'cjs',
			outfile: outFile,
			external: externalDependencies,
			plugins: [
				esbuildDecorators({
					tsconfig: TSCONFIG_PATH,
					cwd: localDir,
				}),
			],
			metafile: true,
			minify: true,
			tsconfig: TSCONFIG_PATH,
		});

		const outputs = data.metafile?.outputs;

		return {
			path: path.resolve(__dirname, outFile),
			downloadDependenciesTime: round(
				endDownloadDependencies - startDownloadDependencies,
				3,
			),
			buildTime: round(performance.now() - startBuild, 3),
			size: outputs ? Object.values(outputs)[0]?.bytes : undefined,
		};
	}

	async downloadPackages(cwd: string, packages: string[]): Promise<string> {
		console.log(
			`[DIAGNOSTICS] Starting package installation in directory: ${cwd}`,
		);
		console.log(
			`[DIAGNOSTICS] Packages to install: ${packages.join(', ')}`,
		);

		try {
			console.log('[DIAGNOSTICS] Running "pnpm add"...');
			const installResult = await execAsync(
				`pnpm config set enable-pre-post-scripts true && pnpm add --unsafe-perm ${packages.join(' ')}`,
				{ cwd },
			);
			console.log('[DIAGNOSTICS] pnpm add STDOUT:', installResult.stdout);
			console.error(
				'[DIAGNOSTICS] pnpm add --unsafe-perm STDERR:',
				installResult.stderr,
			); // Log stderr as an error to make it visible

			console.log('[DIAGNOSTICS] Running "pnpm rebuild"...');
			const rebuildResult = await execAsync(`pnpm rebuild`, { cwd });
			console.log(
				'[DIAGNOSTICS] pnpm rebuild STDOUT:',
				rebuildResult.stdout,
			);
			console.error(
				'[DIAGNOSTICS] pnpm rebuild STDERR:',
				rebuildResult.stderr,
			); // Log stderr as an error

			if (installResult.stderr || rebuildResult.stderr) {
				console.error(
					'[DIAGNOSTICS] An error was detected in stderr. Throwing exception.',
				);
				throw new InternalServerErrorException(
					installResult.stderr || rebuildResult.stderr,
				);
			}

			console.log(
				'[DIAGNOSTICS] Package installation process completed without throwing an exception.',
			);
			return installResult.stdout;
		} catch (error) {
			console.error(
				'[DIAGNOSTICS] An exception occurred during the execAsync call for package installation:',
				error,
			);
			// Re-throw the error to let the application handle it as before
			throw error;
		}
	}

	async getPackageJson(path: string): Promise<any> {
		const result = await import(path, {
			with: { type: 'json' },
			assert: { type: 'json' },
		});

		return result.default;
	}
}
