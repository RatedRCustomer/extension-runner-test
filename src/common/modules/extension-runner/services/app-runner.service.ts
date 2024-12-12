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
						const vm = await this.runApp(app);
						this.registerApp(app, vm);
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

	getVMByTenantIdAndAppName(
		tenantId: number,
		appName: string,
	): VirtualMachine | undefined {
		return this.getVMByTenantId(tenantId).find(
			({ name }) => name === appName,
		);
	}

	async createApp(entity: DeepPartial<AppEntity>): Promise<AppEntity> {
		return this.appService.createApp(entity);
	}

	async runApp(app: AppEntity): Promise<VirtualMachine> {
		const repoUrl = join(BASE_REPOS_URL, app.name);
		const localUrl = await this.repositoryService.cloneOrUpdateRepo(
			app.repositoryUrl,
			repoUrl,
		);

		return VirtualMachine.create(app.name, localUrl);
	}

	async reloadApp(appName: string) {
		console.time(`Reload "${appName}" app`);

		const app = await this.appService.getAppByNameOrError(appName);
		const vm = await this.runApp(app);

		this.replaceApp(app, vm);

		console.timeEnd(`Reload "${appName}" app`);
	}

	registerApp(app: AppEntity, vm: VirtualMachine): void {
		const appVMs = (this.appVMs[app.tenantId] ??= []);
		appVMs.push(vm);
	}

	replaceApp(app: AppEntity, vm: VirtualMachine): void {
		const appVMs = (this.appVMs[app.tenantId] ??= []);
		const index = appVMs.findIndex((appVM) => appVM.name === app.name);

		if (index < 0) appVMs.push(vm);
		else appVMs[index] = vm;
	}

	async removeAppByName(appName: string): Promise<AppEntity> {
		const app = await this.appService.getAppByNameOrError(appName);
		this.removeApp(app);

		await this.appService.removeAppByName(app.name);

		return app;
	}

	private removeApp(app: AppEntity): void {
		const appVMs = this.appVMs[app.tenantId];
		const index =
			appVMs?.findIndex((appVM) => appVM.name === app.name) || -1;

		if (index >= 0) appVMs?.splice(index, 1);
	}
}
