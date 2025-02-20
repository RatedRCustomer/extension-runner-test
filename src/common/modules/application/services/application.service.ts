import { Injectable, OnModuleInit } from '@nestjs/common';
import { WorkerThreadsService } from './worker-threads.service';
import { AppEntity, AppService } from '../../database';
import { Application } from '../application';
import { RepositoryService } from '../../git';
import path from 'path';
import { GrpcUtil } from '@suppa/sdk';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';
import { entityBuilderDefinition } from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../../configs';

const BASE_REPOS_URL = path.resolve(process.cwd(), 'dist/applications');
const WORKER_THREADS_RUNNING_FILE = path.resolve(
	process.cwd(),
	'dist/app/worker-threads/main.js',
);

@Injectable()
export class ApplicationService implements OnModuleInit {
	readonly grpcClient: GrpcUtil;
	private applications: Map<number, Application[] | undefined> = new Map();

	constructor(
		private readonly workerThreadsService: WorkerThreadsService,
		private readonly repositoryService: RepositoryService,
		private readonly appService: AppService,
	) {
		const gRPC = loadPackageDefinition(entityBuilderDefinition)
			.entity_data as any;
		const client = new gRPC.EntityDataService(
			entityBuilderConfig.url,
			credentials.createInsecure(),
		);

		this.grpcClient = new GrpcUtil({ client });
	}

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

	async runApplication(appEntity: AppEntity): Promise<Application> {
		const appLocalPath = path.join(BASE_REPOS_URL, appEntity.name);

		const cloneOrUpdateTime =
			await this.repositoryService.cloneOrUpdateRepo(
				appEntity.repositoryUrl,
				appLocalPath,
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

	getApplicationsByTenantId(tenantId: number): Application[] {
		return this.applications.get(tenantId) || [];
	}

	registerApplication(application: Application): void {
		const { tenantId } = application.appEntity;
		const tenantApps = this.getApplicationsByTenantId(tenantId);

		tenantApps.push(application);

		this.applications.set(tenantId, tenantApps);
	}
}
