import {
	Injectable,
	Logger,
	NotFoundException,
	OnModuleInit,
} from '@nestjs/common';
import { AppEntity, AppService } from '../../database';
import { join, resolve } from 'path';
import { RepositoryService } from '../../git';
import { VirtualMachine } from '../../../utils';
import { DeepPartial } from 'typeorm';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';
import { entityBuilderDefinition } from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../../configs';
import { GrpcUtil } from '@suppa/sdk';

const BASE_REPOS_URL = resolve(__dirname, '../../../../temp');
const WARN_GET_REPOSITORY_SIZE = 1000;

@Injectable()
export class AppRunnerService implements OnModuleInit {
	readonly grpcClient: GrpcUtil;

	private apps: Map<number, VirtualMachine[] | undefined> = new Map();
	// private apps: Record<string, VirtualMachine[] | undefined> = {};

	constructor(
		private readonly appService: AppService,
		private readonly repositoryService: RepositoryService,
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
		return this.apps.get(tenantId) || [];
	}

	getVMByTenantIdAndNameOrError(
		tenantId: number,
		appName: string,
	): VirtualMachine {
		const vm = this.getVMByTenantId(tenantId).find(
			({ name }) => name === appName,
		);

		if (!vm)
			throw new NotFoundException({
				message: 'Virtual Machine not found.',
				tenantId,
				appName,
			});

		return vm;
	}

	async createApp(entity: DeepPartial<AppEntity>): Promise<AppEntity> {
		return this.appService.createApp(entity);
	}

	async runApp(app: AppEntity): Promise<VirtualMachine> {
		const localPath = join(BASE_REPOS_URL, app.name);
		const getRepoTime = await this.repositoryService.cloneOrUpdateRepo(
			app.repositoryUrl,
			localPath,
		);

		const bundle = await this.repositoryService.build(localPath);

		Logger[getRepoTime > WARN_GET_REPOSITORY_SIZE ? 'warn' : 'log'](
			{
				appName: app.name,
				message: 'Run application',
				cloneTime: getRepoTime,
				buildTime: bundle.time,
				bundleSize: bundle.size || null,
			},
			AppRunnerService.name,
		);

		const env =
			app.envs?.reduce((obj: any, item) => {
				obj[item.key] = item.value;

				return obj;
			}, {}) || {};

		return VirtualMachine.create(app.name, bundle.path, env);
	}

	async reloadApp(appName: string) {
		console.time(`Reload "${appName}" app`);

		const app = await this.appService.getAppByNameOrError(appName);
		const vm = await this.runApp(app);

		this.replaceApp(app, vm);

		console.timeEnd(`Reload "${appName}" app`);
	}

	replaceApp(app: AppEntity, vm: VirtualMachine): void {
		this.removeApp(app);
		this.registerApp(app, vm);
	}

	async removeAppByName(appName: string): Promise<AppEntity> {
		const app = await this.appService.getAppByNameOrError(appName);
		this.removeApp(app);

		await this.appService.removeAppByName(app.name);

		return app;
	}

	registerApp(app: AppEntity, vm: VirtualMachine): void {
		const { tenantId } = app;
		const tenantApps = this.apps.get(tenantId) || [];

		tenantApps.push(vm);

		this.apps.set(tenantId, tenantApps);
	}

	private removeApp(app: AppEntity): void {
		const { name, tenantId } = app;

		const tenantApps = this.apps.get(tenantId);

		if (!tenantApps?.length) return;

		const index = tenantApps?.findIndex((app) => app.name === name) || -1;

		console.log(index, tenantApps);

		if (index >= 0) tenantApps?.splice(index, 1);

		console.log(tenantApps);
		console.log('--------');

		this.apps.set(tenantId, tenantApps);
	}
}
