import 'tsconfig-paths/register';
import { createContext, Script } from 'vm';
import {
	BaseEntity,
	EXTENSION_METADATA_KEY,
	HOOK_METADATA_KEY,
	HookTypeEnum,
	JOB_HOOK_METADATA_KEY,
	JOB_METADATA_KEY,
	Manager,
} from '@suppa/sdk';
import { IAccountPayload } from '@suppa/proto-definitions';
import { DiscoveryService, NestFactory } from '@nestjs/core';
import fs from 'fs';

export class VirtualMachine {
	private sandbox: Sandbox;
	name: string;

	private constructor() {}

	static async create(
		name: string,
		localUrl: string,
	): Promise<VirtualMachine> {
		const instance = new this();

		instance.name = name;
		instance.sandbox = {
			require: this.safeRequire,
			exports: {},
			module: {},
			controllers: {},
			extensions: [],
			jobs: [],
			console,
			NestFactory,
			EXTENSION_METADATA_KEY,
			JOB_METADATA_KEY,
			JOB_HOOK_METADATA_KEY,
			HOOK_METADATA_KEY,
			Reflect,
			DiscoveryService,
		};

		const context = createContext(instance.sandbox);

		const script = new Script(`
			${fs.readFileSync(localUrl)}
			
			const bootstrap = async () => {
				const app = await NestFactory.createApplicationContext(exports.AppModule);
				await app.init()
			
				const discoveryService = app.get(DiscoveryService);
				const providers = discoveryService.getProviders();

				for (const { metatype, instance } of providers) {
				  if (!metatype || !instance) continue;
				  
					const jobMetadata = Reflect.getMetadata(JOB_METADATA_KEY, metatype);
					const extensionMetadata = Reflect.getMetadata(EXTENSION_METADATA_KEY, metatype);
					
					if (jobMetadata) {
						const hooks = Reflect.getMetadata(JOB_HOOK_METADATA_KEY, metatype);
					
					   jobs.push({
					   		instance,
					   		metadata: jobMetadata,
					   		hooks
					   });
					}
					
					if (extensionMetadata) {
						const hooks = Reflect.getMetadata(HOOK_METADATA_KEY, metatype);
					
						extensions.push({
							instance,
							metadata: extensionMetadata,
							hooks
						});
					}
				}

				extensions.sort(
					(a, b) => (b.metadata.priority || 0) - (a.metadata.priority || 0),
				);
			}
			
			bootstrap()
    	`);

		await script.runInNewContext(context, {
			displayErrors: true,
		});

		return instance;
	}

	beforeSelect(
		table: string,
		query: Record<string, any>,
		manager: Manager,
		account: IAccountPayload,
	) {
		return this.callHookInVm(
			HookTypeEnum.BeforeSelect,
			table,
			query,
			manager,
			account,
		);
	}

	beforeInsert(
		table: string,
		query: Record<string, any>,
		manager: Manager,
		account: IAccountPayload,
	) {
		return this.callHookInVm(
			HookTypeEnum.BeforeInsert,
			table,
			query,
			manager,
			account,
		);
	}

	beforeUpdate(
		table: string,
		query: Record<string, any>,
		manager: Manager,
		account: IAccountPayload,
	) {
		return this.callHookInVm(
			HookTypeEnum.BeforeUpdate,
			table,
			query,
			manager,
			account,
		);
	}

	afterSelect<T extends BaseEntity = BaseEntity>(
		table: string,
		records: T[],
		manager: Manager,
		account: IAccountPayload,
	) {
		return this.callHookInVm(
			HookTypeEnum.AfterSelect,
			table,
			records,
			manager,
			account,
		);
	}

	afterInsert<T extends BaseEntity = BaseEntity>(
		table: string,
		records: T[],
		manager: Manager,
		account: IAccountPayload,
	) {
		return this.callHookInVm(
			HookTypeEnum.AfterInsert,
			table,
			records,
			manager,
			account,
		);
	}

	afterUpdate<T extends BaseEntity = BaseEntity>(
		table: string,
		records: T[],
		manager: Manager,
		account: IAccountPayload,
	) {
		return this.callHookInVm(
			HookTypeEnum.AfterUpdate,
			table,
			records,
			manager,
			account,
		);
	}

	runJobHooks(jobName: string, manager: any): Promise<void> {
		const { jobs } = this.sandbox;
		const methodSandbox = {
			job: jobs.find(({ metadata }) => metadata.name === jobName),
			console,
			params: { manager },
		};

		const script = new Script(`
        	function method() {
        		job.hooks.forEach(hook => {
        			job.instance[hook](params.manager)
        		})
        	}
        	
        	method();
    	`);

		const methodContext = createContext(methodSandbox);

		return script.runInContext(methodContext, { displayErrors: true });
	}

	private async callHookInVm<T>(
		hook: HookTypeEnum,
		table: string,
		result: T,
		manager: any,
		account: any,
	): Promise<T> {
		const { extensions } = this.sandbox;
		const methodSandbox = {
			extensions,
			console,
			params: { result, manager, account, table },
		};

		const script = new Script(`
        	async function method() {
        		let data = params.result;
        		const mappedExt = extensions.filter(({ metadata }) => metadata.table === params.table);
        		
        		for (const { instance, hooks } of mappedExt) {
        			const hookNames = hooks['${hook}'] || [];
        			
        			for (const methodName of hookNames) {
        				data = await instance[methodName](data, params.manager, params.account);
        			}
        		}
        		
        		return data;
        	}
        	
        	method();
    	`);

		const methodContext = createContext(methodSandbox);

		return script.runInNewContext(methodContext, { displayErrors: true });
	}

	private static get safeRequire() {
		const whiteList = [
			'@suppa/sdk',
			'@suppa/proto-definitions',
			'moment',
			'moment-business-time',
			'@nestjs',
			'@swc',
		];

		return (moduleName: string) => {
			if (whiteList.some((pack) => moduleName.startsWith(pack))) {
				return require(moduleName);
			}
			throw new TypeError(`Module "${moduleName}" is not allowed`);
		};
	}
}

interface Sandbox {
	controllers: any[];
	extensions: any[];
	jobs: any[];
	result?: any;
	[key: string]: any;
}
