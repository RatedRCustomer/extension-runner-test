import 'tsconfig-paths/register';
import { Context, createContext, Script } from 'vm';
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
import fs from 'fs';

export class VirtualMachine {
	private readonly sandbox: Sandbox;
	private readonly context: Context;
	readonly name: string;

	constructor(name: string, localUrl: string) {
		this.name = name;
		this.sandbox = {
			jobs: [],
			extensions: [],
			module: {},
			require: this.safeRequire(),
			Reflect,
			console,
		};
		this.context = createContext(this.sandbox);

		const script = new Script(`
			${fs.readFileSync(localUrl)}
			
			const classDefinitions = typeof src_default === 'object' ? Object.values(src_default) 
				: typeof src_exports === 'object' ? Object.values(src_exports)
				: typeof module.exports === 'object' ? Object.values(module.exports)
				: []
			
			classDefinitions.forEach((Class) => {
				const jobMetadata = Reflect.getMetadata('${JOB_METADATA_KEY}', Class);
				const extensionMetadata = Reflect.getMetadata('${EXTENSION_METADATA_KEY}', Class);
								
				if (jobMetadata) {
					const hooks = Reflect.getMetadata('${JOB_HOOK_METADATA_KEY}', Class);
					
	   				jobs.push({
	   					instance: new Class(),
	   					metadata: jobMetadata,
	   					hooks
	   				});
   				}
				
				if (extensionMetadata) {
					const hooks = Reflect.getMetadata('${HOOK_METADATA_KEY}', Class);
					
					extensions.push({
						instance: new Class(),
						metadata: extensionMetadata,
						hooks
					});
				}
			});

			extensions.sort(
				(a, b) => (b.metadata.priority || 0) - (a.metadata.priority || 0),
			);
    	`);

		script.runInContext(this.context, {
			timeout: 300,
			displayErrors: false,
		});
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

		return script.runInContext(methodContext, { displayErrors: true });
	}

	private safeRequire() {
		return (moduleName: string) => {
			if (
				[
					'@suppa/sdk',
					'@suppa/proto-definitions',
					'moment',
					'moment-business-time',
				].includes(moduleName)
			) {
				return require(moduleName);
			}
			throw new TypeError(`Module '${moduleName}' is not allowed`);
		};
	}
}

interface Sandbox {
	extensions: any[];
	jobs: any[];
	result?: any;
	[key: string]: any;
}
