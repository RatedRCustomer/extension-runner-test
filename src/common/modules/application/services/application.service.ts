import { Injectable, OnModuleInit } from '@nestjs/common';
import { WorkerThreadsService } from './worker-threads.service';
import { AppEntity, AppService } from '../../database';
import { Application } from '../application';
import { RepositoryService } from '../../git';
import path from 'path';
import { isInt } from 'class-validator';
import { DeepPartial, UpdateResult } from 'typeorm';

const BASE_REPOS_URL = path.resolve(process.cwd(), 'dist/applications');
const WORKER_THREADS_RUNNING_FILE = path.resolve(
	process.cwd(),
	'dist/app/worker/main.js',
);

@Injectable()
export class ApplicationService implements OnModuleInit {
	private applications: Map<number, Application[] | undefined> = new Map();

	constructor(
		private readonly workerThreadsService: WorkerThreadsService,
		private readonly repositoryService: RepositoryService,
		private readonly appService: AppService,
	) {}

	async onModuleInit() {
		console.group('App starting:');
		const appBatch = this.appService.getAppsGen(10);

		for await (const apps of appBatch) {
			console.time(`Batch ${apps.length} apps`);

			await Promise.allSettled(
				apps.map(async (appEntity) => {
					try {
						const application =
							await this.runApplication(appEntity);

						this.registerApplication(application);
					} catch (e) {
						console.log(
							`App "${appEntity.name}" error:`,
							e.message,
						);
						throw e;
					}
				}),
			);

			console.timeEnd(`Batch ${apps.length} apps`);
		}

		console.groupEnd();
	}

	async createAppEntity(entity: DeepPartial<AppEntity>): Promise<AppEntity> {
		return this.appService.createApp(entity);
	}

	async runApplication(appEntity: AppEntity): Promise<Application> {
		const appLocalPath = path.join(BASE_REPOS_URL, appEntity.name);

		const cloneOrUpdateTime =
			await this.repositoryService.cloneOrUpdateRepo(
				appEntity.repositoryUrl,
				appLocalPath,
				appEntity.branch,
			);

		const worker = await this.workerThreadsService.runWorker(
			WORKER_THREADS_RUNNING_FILE,
			{
				env: { cwd: appLocalPath },
				appEntity,
			},
		);

		return new Application(worker, appEntity);
	}

	async updateAppBranch(name: string, branch: string): Promise<UpdateResult> {
		return this.appService.updateAppBranch(name, branch);
	}

	async reloadApplicationByName(appName: string): Promise<void> {
		const appEntity = await this.appService.getAppByNameOrError(appName);

		return this.reloadApplication(appEntity);
	}

	private async reloadApplication(appEntity: AppEntity): Promise<void> {
		console.time(`Reload "${appEntity.name}" app`);

		const application = await this.runApplication(appEntity);
		await this.replaceApplication(appEntity, application);

		console.timeEnd(`Reload "${appEntity.name}" app`);
	}

	async replaceApplication(
		appEntity: AppEntity,
		application: Application,
	): Promise<void> {
		await this.removeApplication(appEntity);
		this.registerApplication(application);
	}

	registerApplication(application: Application): void {
		const { tenantId } = application.appEntity;
		const tenantApps = this.getApplicationsByTenantId(tenantId);

		tenantApps.push(application);

		this.applications.set(tenantId, tenantApps);
	}

	async removeApplicationByName(appName: string): Promise<void> {
		const appEntity = await this.appService.getAppByNameOrError(appName);

		return this.removeApplication(appEntity);
	}

	private async removeApplication(appEntity: AppEntity): Promise<void> {
		const { id, tenantId } = appEntity;

		const tenantApps = this.getApplicationsByTenantId(tenantId);

		const index = tenantApps.findIndex((app) => app.appEntity.id === id);

		if (isInt(index) && index >= 0) {
			const application = tenantApps[index];
			await application.stop();

			tenantApps?.splice(index, 1);
		}
	}

	getApplicationsByTenantId(tenantId: number): Application[] {
		return this.applications.get(tenantId) || [];
	}

	getApplicationById(tenantId: number, id: number): Application | undefined {
		const tenantApps = this.getApplicationsByTenantId(tenantId);

		return tenantApps.find((app) => app.appEntity.id === id);
	}
}
