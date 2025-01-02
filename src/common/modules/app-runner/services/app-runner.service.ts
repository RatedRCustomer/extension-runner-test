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

	private appVMs: Record<string, VirtualMachine[] | undefined> = {};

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
		return this.appVMs[tenantId] || [];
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
				message: 'Update or register application',
				cloneTime: getRepoTime,
				buildTime: bundle.time,
				bundleSize: bundle.size || null,
			},
			AppRunnerService.name,
		);

		const env = app.envs.reduce<Record<string, string>>((obj, item) => {
			if (!item.deletedAt) obj[item.key] = item.value;

			return obj;
		}, {});

		return VirtualMachine.create(app.name, bundle.path, env);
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
