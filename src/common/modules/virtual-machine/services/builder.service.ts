import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { esbuildDecorators } from '@anatine/esbuild-decorators';
import { exec } from 'child_process';
import { promisify } from 'util';
import { round } from 'lodash';
import esbuild from 'esbuild';
import path from 'path';
import { readFile } from 'node:fs/promises';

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
		try {
			if (!packages.length) return '';
			const installResult = await execAsync(
				`pnpm add ${packages.join(' ')}`,
				{ cwd },
			);
			return installResult.stdout;
		} catch (error) {
			console.error('[DIAGNOSTICS] pnpm add failed:', error);
			throw error;
		}
	}

	async getPackageJson(pkgPath: string): Promise<any> {
		const text = await readFile(pkgPath, 'utf8');
		return JSON.parse(text);
	}
}
