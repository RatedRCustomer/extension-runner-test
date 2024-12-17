import 'tsconfig-paths/register';
import { createContext, Script } from 'vm';
import {
	Account,
	EXTENSION_METADATA_KEY,
	HOOK_METADATA_KEY,
	HookTypeEnum,
	JOB_HOOK_METADATA_KEY,
	JOB_METADATA_KEY,
	Manager,
	MethodTypeEnum,
} from '@suppa/sdk';
import { DiscoveryService, NestFactory } from '@nestjs/core';
import fs from 'fs';
import {
	METHOD_METADATA,
	PATH_METADATA,
	ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'ALL'] as const;

export class VirtualMachine {
	private sandbox: Sandbox;
	name: string;

	private constructor() {}

	static async create(
		name: string,
		localUrl: string,
	): Promise<VirtualMachine> {
		const instance = new this();

		const sandbox = {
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
			PATH_METADATA,
			METHOD_METADATA,
			HTTP_METHODS,
			ROUTE_ARGS_METADATA,
		};

		const context = createContext(sandbox);
		const script = new Script(`
			${fs.readFileSync(localUrl)}
			${this.initialVMCode}
    	`);

		await script.runInNewContext(context, {
			displayErrors: true,
		});

		instance.name = name;
		instance.sandbox = sandbox;

		return instance;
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

	async callExtensionHook<T>(
		hook: HookTypeEnum,
		table: string,
		result: T,
		manager: Manager,
		account: Account,
	): Promise<T> {
		const { extensions } = this.sandbox;
		const methodSandbox = {
			extensions,
			console,
			hook,
			params: { result, manager, account, table },
		};

		const script = new Script(`
        	async function method() {
        		let data = params.result;
        		
        		for (const { instance, hooks, metadata } of extensions) {
        			if (metadata.table !== params.table) continue;
        			
        			const hookNames = hooks[hook] || [];
        			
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

	getControllerHook(method: MethodTypeEnum, path: string) {
		return async (data: any, manager: Manager, account: Account) => {
			const { controllers } = this.sandbox;
			const methodSandbox = {
				controllers,
				console,
				params: { manager, account, data },
				providedMetadata: { path, method },
			};

			const script = new Script(`
        		async function method() {
					const { path, method } = providedMetadata;
					
					const controller = controllers[path];
					const methodMetadata = controller?.[method];
					
					if (!methodMetadata)
							throw Error('Method ' + method + ': "' + path + '" ' + 'is not implemented.')
							
					const { manager, account, data } = params;
        			
					return controller.instance[methodMetadata.methodName](data, manager, account);
        		}
        		
				method();
    		`);

			const methodContext = createContext(methodSandbox);

			return script.runInContext(methodContext, {
				displayErrors: true,
			});
		};
	}

	hasController(path: string): boolean {
		return !!this.sandbox.controllers[path];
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

	private static get initialVMCode(): string {
		return `
			const getExtensions = (providers) => {
				const result = {
					extensions: [],
					jobs: []
				}
	
				for (const { metatype, instance } of providers) {
				  if (!metatype) continue;
				  
					const jobMetadata = Reflect.getMetadata(JOB_METADATA_KEY, metatype);
					const extensionMetadata = Reflect.getMetadata(EXTENSION_METADATA_KEY, metatype);
					
					if (jobMetadata) {
						const hooks = Reflect.getMetadata(JOB_HOOK_METADATA_KEY, metatype);
					
					   result.jobs.push({
					   		instance,
					   		metadata: jobMetadata,
					   		hooks
					   });
					}
					
					if (extensionMetadata) {
						const hooks = Reflect.getMetadata(HOOK_METADATA_KEY, metatype);
					
						result.extensions.push({
							instance,
							metadata: extensionMetadata,
							hooks
						});
					}
				}
				
				result.extensions.sort(
					(a, b) => (b.metadata.priority || 0) - (a.metadata.priority || 0),
				);
				
				return result;
			}

			const getControllers = (nestControllers) => {
				const regControllers = {}
	
				for (const { metatype, instance } of nestControllers) {
					if (!metatype) continue;
				
				    const controllerPath = Reflect.getMetadata(PATH_METADATA, metatype) + '/' || '';
					const prototype = metatype.prototype
				    const methodNames = Object.getOwnPropertyNames(prototype)
				
				    methodNames.forEach((methodName) => {
						if (methodName === 'constructor') return;
					
						const methodHandler = prototype[methodName];
						const httpMethodIndex = Reflect.getMetadata(METHOD_METADATA, methodHandler);
						const path = Reflect.getMetadata(PATH_METADATA, methodHandler) || '';
					
						if (typeof httpMethodIndex === 'number') {
							const metaPath = controllerPath + path;
					
							regControllers[metaPath] ??= {
								instance
				  			};
				  			regControllers[metaPath][HTTP_METHODS[httpMethodIndex]] = {
				  				methodName
				  			};
						}
				    });
					
					return regControllers;
				}
			}
			
			const bootstrap = async () => {
				const app = await NestFactory.createApplicationContext(exports['AppModule']);
				await app.init()
				
				const discoveryService = app.get(DiscoveryService);
				const providers = discoveryService.getProviders();
				const nestControllers = discoveryService.getControllers();
				
				const services = getExtensions(providers)

				jobs = services.jobs
				extensions = services.extensions
				controllers = getControllers(nestControllers)
			}
			
			bootstrap()
		`;
	}
}

interface Sandbox {
	controllers: Record<
		string,
		{ instance: any; metadata: Record<string, { methodName: string }> }
	>;
	extensions: { instance: any; metadata: any; hooks: any }[];
	jobs: { instance: any; metadata: any; hooks: any }[];
	[key: string]: any;
}
