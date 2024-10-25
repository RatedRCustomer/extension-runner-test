import { Injectable, OnModuleInit } from '@nestjs/common';
import { AppEntity, AppService } from '../../database';
import { join, resolve } from 'path';
import { RepositoryService } from '../../git';
import { VirtualMachine } from '../../../utils';
import { DeepPartial } from 'typeorm';

const BASE_REPOS_URL = resolve(__dirname, '../../../../temp');

@Injectable()
export class AppRunnerService implements OnModuleInit {
	private appVMs: Record<string, VirtualMachine[] | undefined> = {};

	constructor(
		private readonly appService: AppService,
		private readonly repositoryService: RepositoryService,
	) {}

	async onModuleInit() {
		console.group('App starting:');
		const appBatch = this.appService.getAppsGen(10);

		for await (const apps of appBatch) {
			console.time(`Batch ${apps.length} apps`);

			await Promise.allSettled(
				apps.map(async (app) => {
					try {
						await this.runApp(app);
					} catch (e) {
						console.log(`App "${app.name}" error:`, e.message);
						throw e;
					}
				}),
			);

			console.timeEnd(`Batch ${apps.length} apps`);
		}
		console.groupEnd();
	}

	getVMByTenantId(tenantId: number): VirtualMachine[] {
		return this.appVMs[tenantId] || [];
	}

	async createNewApp(entity: DeepPartial<AppEntity>): Promise<void> {
		const app = await this.appService.createApp(entity);
		await this.runApp(app);
	}

	async removeByAppName(appName: string): Promise<AppEntity> {
		const app = await this.appService.getAppByNameOrError(appName);

		this.appVMs[app.tenantId] =
			this.appVMs[app.tenantId]?.filter(
				({ name }) => name !== app.name,
			) || [];

		return app;
	}

	async runByAppName(appName: string): Promise<void> {
		const app = await this.appService.getAppByNameOrError(appName);

		return this.runApp(app);
	}

	async runApp(app: AppEntity): Promise<void> {
		const repoUrl = join(BASE_REPOS_URL, app.name);
		const localUrl = await this.repositoryService.cloneOrUpdateRepo(
			app.repositoryUrl,
			repoUrl,
		);

		const vm = new VirtualMachine(app.name, localUrl, 'query_builder');

		this.appVMs[app.tenantId] ??= [];
		this.appVMs[app.tenantId]?.push(vm);
	}
}
