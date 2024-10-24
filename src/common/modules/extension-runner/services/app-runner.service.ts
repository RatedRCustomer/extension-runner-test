import { Injectable, OnModuleInit } from '@nestjs/common';
import { AppEntity, AppService } from '../../database';
import { join, resolve } from 'path';
import { RepositoryService } from '../../git';
import { VirtualMachine } from '../../../utils';

const BASE_REPOS_URL = resolve(__dirname, '../../../../temp');

@Injectable()
export class AppRunnerService implements OnModuleInit {
	private apps: Record<string, VirtualMachine[]> = {};

	constructor(
		private readonly appService: AppService,
		private readonly repositoryService: RepositoryService,
	) {}

	async onModuleInit() {
		const appBatch = this.appService.getAppsGen(10);

		for await (const apps of appBatch) {
			console.time('App batch');

			await Promise.allSettled(
				apps.map(async (app) => {
					const vm = await this.runApp(app);

					this.apps[app.tenantId] ??= [];
					this.apps[app.tenantId].push(vm);
				}),
			);

			console.timeEnd('App batch');
			console.log('===========');
		}
	}

	getVMByTenantId(tenantId: number): VirtualMachine[] {
		return this.apps[tenantId] || [];
	}

	async runByAppName(appName: string): Promise<VirtualMachine> {
		const app = await this.appService.getAppByNameOrError(appName);

		return this.runApp(app);
	}

	private async runApp(app: AppEntity): Promise<VirtualMachine> {
		const repoUrl = join(BASE_REPOS_URL, app.name);
		const localUrl = await this.repositoryService.cloneOrUpdateRepo(
			app.repositoryURL,
			repoUrl,
		);

		return new VirtualMachine(localUrl, 'query_builder');
	}
}
