import {
	Injectable,
	Logger,
	NotFoundException,
	OnModuleInit,
} from '@nestjs/common';
import { WorkerThreadsService } from './worker-threads.service';
import { ApplicationWithSchema, AppService } from '../../rabbitmq';
import { App } from '../app';
import { RepositoryService } from '../../git';
import path from 'path';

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
		const applications = await this.appService.getApplications();
		const label = `Apps started ${applications.length} apps`;

		console.group(
			`Apps starting (${applications.map(({ name }: any) => name).join(', ') || 'none'}):`,
		);
		console.time(label);

		await Promise.allSettled(
			applications.map(async (application) => {
				try {
					await this.runApplication(application);
				} catch (e) {
					Logger.error(
						`Error at application "${application.name}": ${e.message}`,
						e.stack,
					);
					throw e;
				}
			}),
		);

		console.timeEnd(label);

		console.groupEnd();
	}

	async runApplication(application: ApplicationWithSchema): Promise<App> {
		const { branch, repositoryUrl, name, schema } = application;
		const appLocalPath = path.join(BASE_REPOS_URL, `${schema}_${name}`);

		console.log(`Run/reload ${schema}:"${name}" app`);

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

	stopApplication(id: number, schema: string): void {
		const tenantApps = this.getApplicationsBySchema(schema);

		const index = tenantApps.findIndex((app) => app.appEntity.id === id);

		if (index >= 0) {
			const application = tenantApps[index];
			tenantApps.splice(index, 1);

			setTimeout(() => application.stop(), 5000);
		}
	}

	getApplicationsBySchema(schema: string): App[] {
		return this.applications.get(schema) || [];
	}

	getApplicationById(id: number, schema: string): App | undefined {
		const tenantApps = this.getApplicationsBySchema(schema);

		return tenantApps.find((app) => app.appEntity.id === id);
	}

	getApplicationByIdOrError(id: number, schema: string): App {
		const application = this.getApplicationById(id, schema);

		if (!application)
			throw new NotFoundException(
				`Application with id ${id} in schema "${schema}" not found`,
			);

		return application;
	}

	private registerApplication(application: App): void {
		const {
			appEntity: { id, schema },
		} = application;

		this.stopApplication(id, schema);

		const tenantApps = this.getApplicationsBySchema(schema);

		tenantApps.push(application);

		this.applications.set(schema, tenantApps);
	}
}
