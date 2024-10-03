import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { resolve } from 'node:path';
import { Extension, GrpcUtil } from '@suppa/sdk';
import { entityBuilderDefinition } from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../../configs';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';
import { basename, join } from 'path';
import { promises as fs } from 'fs';
import { AppService } from '../../database';

@Injectable()
export class ExtensionRunnerService implements OnModuleInit {
	private _extensions: Extension[] = [];
	grpcClient: GrpcUtil;

	constructor(private readonly appService: AppService) {
		const gRPC = loadPackageDefinition(entityBuilderDefinition)
			.entity_data as any;
		const client = new gRPC.EntityDataService(
			entityBuilderConfig.url,
			credentials.createInsecure(),
		);

		this.grpcClient = new GrpcUtil({ client });
	}

	async onModuleInit() {
		const baseDir = resolve(__dirname, '../../../extensions');

		const modules = await this.loadModules(baseDir);
		this._extensions = modules.sort(
			(inst1, inst2) => inst2.priority - inst1.priority,
		);

		console.log(
			`Extensions:`,
			this._extensions.map((i) => i.table),
		);
	}

	async loadModules(baseDir: string): Promise<Extension[]> {
		const directories = await this.getDirectories(baseDir);
		const extInstances = [];

		const apps = await this.appService.getApps();

		for (const directory of directories) {
			const appInfo = apps.find(
				(app) => app.name === basename(directory),
			);
			if (!appInfo) continue;

			const instances = await this.importModuleClasses(directory);

			if (instances.length) {
				extInstances.push(
					...instances.map(
						(Instance) => new Instance(appInfo.tenantSchema),
					),
				);
			}
		}

		return extInstances;
	}

	async getDirectories(source: string): Promise<string[]> {
		try {
			const entries = await fs.readdir(source, { withFileTypes: true });
			return entries
				.filter((entry) => entry.isDirectory()) // Фильтрация только директорий
				.map((entry) => join(source, entry.name));
		} catch (error) {
			Logger.warn(`Failed to read directory: ${source}`);
			Logger.error(error);
			return [];
		}
	}

	async importModuleClasses(
		directory: string,
	): Promise<(typeof Extension)[]> {
		try {
			const modulePath = join(directory, 'index.js');
			const module = await import(modulePath);
			if (module.default) {
				return module.default.default;
			}
		} catch (error) {
			Logger.error(`Failed to load module from ${directory}:`, error);
		}
		return [];
	}

	get extensions(): Extension[] {
		return this._extensions;
	}
}
