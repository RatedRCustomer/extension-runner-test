import 'tsconfig-paths/register';
import { createContext, Script } from 'vm';
import {
	EXTENSION_METADATA_KEY,
	HOOK_METADATA_KEY,
	HookTypeEnum,
	JOB_HOOK_METADATA_KEY,
	JOB_METADATA_KEY,
	MethodTypeEnum,
	QueryManager,
	TAccount,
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
		manager: QueryManager,
		account: TAccount,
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
		return async (request: any) => {
			const controller = this.sandbox.controllers[path];
			const { methodName, propertyMetadata } = controller[method];

			const methodSandbox = {
				args: this.extractArguments(request, propertyMetadata),
				instance: controller.instance,
				methodName: methodName,
			};

			const script = new Script(`
				instance[methodName](...args);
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

	private extractArguments(req: any, metadata: Record<string, any>): any[] {
		const args: any[] = [];

		for (const [key, meta] of Object.entries(metadata) as [
			string,
			{ data?: string; pipes?: any[] },
		][]) {
			// Separate key to "type" and "index" (example, '6:1')
			const [typeStr, indexStr] = key.split(':');
			const type = parseInt(typeStr, 10);
			const index = parseInt(indexStr, 10);

			const { data } = meta;

			switch (type) {
				case 0: // @Request() / @Req()
					args[index] = req;
					break;
				case 3: // @Body()
					args[index] = data ? req.body?.[data] : req.body;
					break;
				case 4: // @Param()
					args[index] = data ? req.params?.[data] : req.params;
					break;
				case 5: // @Query()
					args[index] = data ? req.query?.[data] : req.query;
					break;
				case 6: // @Headers()
					args[index] = data
						? req.headers?.[data.toLowerCase()]
						: req.headers;
					break;
				case 7: // @Session()
					args[index] = data ? req.session?.[data] : req.session;
					break;
				case 9: // @Account()
					args[index] = req.account;
					break;
				case 10: // @Manager()
					args[index] = req.manager;
					break;
				default:
					args[index] = undefined;
			}
		}

		return args;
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
						const propertyMetadata = Reflect.getMetadata(ROUTE_ARGS_METADATA, metatype, methodName);
						
						if (typeof httpMethodIndex === 'number') {
							const metaPath = controllerPath + path;
					
							regControllers[metaPath] ??= {
								instance
				  			};
				  			regControllers[metaPath][HTTP_METHODS[httpMethodIndex]] = {
				  				methodName,
				  				propertyMetadata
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
		Record<
			MethodTypeEnum,
			{ methodName: string; propertyMetadata: any }
		> & {
			instance: any;
		}
	>;
	extensions: { instance: any; metadata: any; hooks: any }[];
	jobs: { instance: any; metadata: any; hooks: any }[];
	[key: string]: any;
}
