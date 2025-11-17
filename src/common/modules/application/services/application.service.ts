import { Injectable, OnModuleInit } from '@nestjs/common';
import { WorkerThreadsService } from './worker-threads.service';
import { ApplicationWithSchema, AppService } from '../../rabbitmq';
import { App } from '../app';
import { RepositoryService } from '../../git';
import path from 'path';
import { isInt } from 'class-validator';

const BASE_REPOS_URL = path.resolve(process.cwd(), 'dist/applications');
const WORKER_THREADS_RUNNING_FILE = path.resolve(
	process.cwd(),
	'dist/app/worker/main.js',
);

@Injectable()
export class ApplicationService implements OnModuleInit {
	private applications: Map<string, App[]> = new Map();

	constructor(
		private readonly workerThreadsService: WorkerThreadsService,
		private readonly repositoryService: RepositoryService,
		private readonly appService: AppService,
	) {}

	async onModuleInit() {
		const apps = await this.appService.getApplications();
		const label = `Apps started ${apps.length} apps`;

		console.group(
			`Apps starting (${apps.map(({ name }: any) => name).join(', ') || 'none'}):`,
		);
		console.time(label);

		await Promise.allSettled(
			apps.map(async (application) => {
				try {
					const app = await this.runApplication(application);

					this.registerApplication(app);
				} catch (e) {
					throw e;
				}
			}),
		);

		console.timeEnd(label);

		console.groupEnd();
	}

	async runApplication(application: ApplicationWithSchema): Promise<App> {
		const { branch, repositoryUrl, name } = application;
		const appLocalPath = path.join(BASE_REPOS_URL, name);

		await this.repositoryService.cloneOrUpdateRepo(
			repositoryUrl,
			appLocalPath,
			branch,
		);

		const worker = await this.workerThreadsService.runWorker(
			WORKER_THREADS_RUNNING_FILE,
			{
				env: { cwd: appLocalPath },
				application,
			},
		);

		const app = new App(worker, application);

		this.registerApplication(app);

		return app;
	}

	async reloadApplication(application: ApplicationWithSchema): Promise<void> {
		const { id, name, schema } = application;
		console.time(`Reload "${name}" app`);

		const app = await this.runApplication(application);
		await this.replaceApplication(id, schema, app);

		console.timeEnd(`Reload "${name}" app`);
	}

	async stopApplication(id: number, schema: string): Promise<void> {
		const tenantApps = this.getApplicationsBySchema(schema);

		const index = tenantApps.findIndex((app) => app.appEntity.id === id);

		if (isInt(index) && index >= 0) {
			const application = tenantApps[index];
			tenantApps?.splice(index, 1);

			setTimeout(() => application.stop(), 5000);
		}
	}

	getApplicationsBySchema(schema: string): App[] {
		return this.applications.get(schema) || [];
	}

	getAllApplications(): App[] {
		return [...this.applications.values()].flat();
	}

	getApplicationById(id: number, schema: string): App | undefined {
		const tenantApps = this.getApplicationsBySchema(schema);

		return tenantApps.find((app) => app.appEntity.id === id);
	}

	private registerApplication(application: App): void {
		const schema = application.appEntity.schema;
		const tenantApps = this.getApplicationsBySchema(schema);

		tenantApps.push(application);

		this.applications.set(schema, tenantApps);
	}

	private async replaceApplication(
		id: number,
		schema: string,
		app: App,
	): Promise<void> {
		await this.stopApplication(id, schema);
		this.registerApplication(app);
	}
}
