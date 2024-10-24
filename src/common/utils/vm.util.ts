import 'tsconfig-paths/register';
import { Context, createContext, Script } from 'vm';
import { BaseEntity, Extension, Manager } from '@suppa/sdk';
import { IAccountPayload } from '@suppa/proto-definitions';
import fs from 'fs';

export class VirtualMachine {
	private readonly sandbox: Sandbox;
	private readonly context: Context;

	constructor(localUrl: string, schema: string) {
		this.sandbox = {
			console,
			schema,
			require: this.safeRequire(),
			module: {},
		};
		this.context = createContext(this.sandbox);

		try {
			const script = new Script(`
			${fs.readFileSync(localUrl)}
			
        	instances = src_default.map(Ext => new Ext('${schema}'));
    	`);

			script.runInContext(this.context, {
				timeout: 100,
				displayErrors: true,
			});
		} catch (e) {
			console.log(e);
			throw e;
		}
	}

	beforeSelect(
		table: string,
		query: Record<string, any>,
		manager: Manager,
		account: IAccountPayload,
	) {
		return this.callMethodInVm(
			'beforeSelect',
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
		return this.callMethodInVm(
			'beforeInsert',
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
		return this.callMethodInVm(
			'beforeUpdate',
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
		return this.callMethodInVm(
			'afterSelect',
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
		return this.callMethodInVm(
			'afterInsert',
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
		return this.callMethodInVm(
			'afterUpdate',
			table,
			records,
			manager,
			account,
		);
	}

	private async callMethodInVm<T>(
		methodName: string,
		table: string,
		result: T,
		manager: any,
		account: any,
	): Promise<T> {
		const { instances, schema } = this.sandbox;
		const methodSandbox = {
			instances,
			schema,
			params: { result, manager, account, table },
			console,
			require: this.safeRequire,
		};

		const script = new Script(`
        	async function method() {
        		let data = params.result;
        		const mappedInst = instances.filter(i => i.table === params.table);
        		
        		for (const instance of mappedInst) {
        			if (typeof instance.${methodName} === 'function') 
        				data = await instance.${methodName}(data, params.manager, params.account);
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
			throw new Error(`Module '${moduleName}' is not allowed`);
		};
	}
}

interface Sandbox {
	instances?: Extension[];
	console: Console;
	result?: any;
	schema: string;
	[key: string]: any;
}
