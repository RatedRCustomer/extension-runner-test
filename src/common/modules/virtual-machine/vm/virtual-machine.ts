import 'tsconfig-paths/register';
import { createContext, Script } from 'vm';
import {
	EXTENSION_METADATA_KEY,
	ExtensionMetadata,
	HOOK_METADATA_KEY,
	HookTypeEnum,
	JOB_HOOK_METADATA_KEY,
	JOB_METADATA_KEY,
	MethodTypeEnum,
} from '@suppa/sdk';
import fs from 'fs';
import { NotFoundException } from '@nestjs/common';
import { HTTP_METHODS } from './initial-sandbox';
import { DiscoveryModule, DiscoveryService, NestFactory } from '@nestjs/core';
import {
	METHOD_METADATA,
	PATH_METADATA,
	ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

export class VirtualMachine {
	private sandbox: Sandbox;

	private constructor() {}

	static async create(
		localUrl: string,
		env?: Record<string, unknown>,
	): Promise<VirtualMachine> {
		const instance = new this();

		const RuntimeModule = {
			module: class RuntimeModule {},
			imports: [DiscoveryModule],
		};

		const sandbox = {
			require: this.safeRequire,
			module: {},
			exports: {},
			process: { env: env || {} },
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
			RuntimeModule,
			SwaggerModule,
			DocumentBuilder,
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

		instance.sandbox = sandbox;

		return instance;
	}

	getJobHook(jobName: string) {
		const job = this.sandbox.jobs.find(
			({ metadata }) => metadata.name === jobName,
		);

		if (!job) throw new NotFoundException(`Job "${jobName}" not found.`);

		const { instance, hook } = job;

		return async (request: any): Promise<void> => {
			const methodSandbox = {
				instance,
				methodName: hook.methodName,
				args: this.extractArguments(request, hook.propertyMetadata),
			};

			const script = new Script(`
				instance[methodName](...args)
    		`);

			const methodContext = createContext(methodSandbox);

			void script.runInNewContext(methodContext, { displayErrors: true });
		};
	}

	getExtensionHook(hookName: HookTypeEnum, table: string) {
		const extensions: {
			instance: any;
			methodName: string;
			propertyMetadata: any;
		}[] = [];

		for (const ext of this.sandbox.extensions) {
			if (this.skipExtension(ext.metadata, table)) continue;

			const method = ext[hookName];

			if (method)
				extensions.push({
					instance: ext.instance,
					methodName: method.methodName,
					propertyMetadata: method.propertyMetadata,
				});
		}

		return async (queryOrResult: any | any[], request: any) => {
			const initialResult = hookName.startsWith('Before')
				? (request['query'] = queryOrResult)
				: (request['result'] = queryOrResult);

			if (!extensions.length) return initialResult;
			const methodSandbox = {
				extensions: extensions.map(
					({ instance, methodName, propertyMetadata }) => ({
						instance,
						methodName,
						args: this.extractArguments(request, propertyMetadata),
					}),
				),
				initialResult,
				console,
			};

			const script = new Script(`
				const method = async () => {
        			let result = initialResult;
        			
        			for (const { instance, methodName, args } of extensions) {
						const res = await instance[methodName](...args);
						result = res || result;
        			}
        			
        			return result;
        		}
        	
        		method();
    		`);

			const methodContext = createContext(methodSandbox);

			return script.runInNewContext(methodContext, {
				displayErrors: true,
			});
		};
	}

	getControllerHook(method: MethodTypeEnum, path: string) {
		const controller = this.sandbox.controllers[path];

		if (!controller?.[method]) return;

		const { methodName, propertyMetadata } = controller[method];

		return async (request: any) => {
			const methodSandbox = {
				args: this.extractArguments(request, propertyMetadata),
				instance: controller.instance,
				methodName: methodName,
			};

			const script = new Script(`
				instance[methodName](...args);
    		`);

			const methodContext = createContext(methodSandbox);

			return script.runInNewContext(methodContext, {
				displayErrors: true,
			});
		};
	}

	hasController(method: MethodTypeEnum, path: string): boolean {
		const controller = this.sandbox.controllers[path];

		return !!controller?.[method];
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
				case 4: // @Query()
					args[index] = data ? req.query?.[data] : req.query;
					break;
				case 5: // @Param()
					args[index] = data ? req.params?.[data] : req.params;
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
					args[index] = data ? req.account?.[data] : req.account;
					break;
				case 10: // @Manager()
					args[index] = req.manager;
					break;
				case 12: // @Result() - extension
					args[index] = req.result;
					break;
				case 15: // @Context() - extension
					args[index] = data ? req.context?.[data] : req.context;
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
			'crypto',
			'@google-cloud/storage',
			'html-to-text',
		];

		const blackList = [
			'fs',
			'fs/promises',
			'child_process',
			'vm',
			'worker_threads',
			'net',
			'http',
			'https',
			'os',
			'module',
		];

		return (moduleName: string) => {
			// Blacklist is required
			if (blackList.some((pack) => pack === moduleName))
				throw new TypeError(`Module "${moduleName}" is not allowed`);

			// Whitelist is required
			// TODO: turn on white list (temporary disable for Conveniq)
			// if (whiteList.some((pack) => moduleName.startsWith(pack)))
			return require(moduleName);

			//throw new TypeError(`Module "${moduleName}" is not allowed`);
		};
	}

	private static get initialVMCode(): string {
		return `
			const getExtensions = (nestProviders) => {				
				const extensions = []
	
				for (const { metatype, instance } of nestProviders) {
					if (!metatype) continue;
					
					const extensionMetadata = Reflect.getMetadata(EXTENSION_METADATA_KEY, metatype);
					
					if (!extensionMetadata) continue;
				
					const prototype = metatype.prototype
				    const methodNames = Object.getOwnPropertyNames(prototype)
				
					const extension = {
						instance,
						metadata: extensionMetadata
					}
				
				    methodNames.forEach((methodName) => {
						if (methodName === 'constructor') return;
						
						const methodHandler = prototype[methodName];
						const hookType = Reflect.getMetadata(HOOK_METADATA_KEY, methodHandler);
						const propertyMetadata = Reflect.getMetadata(ROUTE_ARGS_METADATA, metatype, methodName) || {};
						
						if (hookType) {
							extension[hookType] ??= {
								methodName,
				  				propertyMetadata
							}
						}
				    });
					
					extensions.push(extension);
				}
				
				return extensions.sort(
					(a, b) => (b.metadata.priority || 0) - (a.metadata.priority || 0),
				); 
			}
			
			const getJobs = (nestProviders) => {				
				const jobs = []
	
				for (const { metatype, instance } of nestProviders) {
					if (!metatype) continue;
					
					const jobMetadata = Reflect.getMetadata(JOB_METADATA_KEY, metatype);
					
					if (!jobMetadata) continue;
				
					const prototype = metatype.prototype
				    const methodNames = Object.getOwnPropertyNames(prototype)
				
					const job = {
						instance,
						metadata: jobMetadata
					}
				
				    methodNames.forEach((methodName) => {
						if (methodName === 'constructor') return;
						
						const methodHandler = prototype[methodName];
						const isJob = Reflect.getMetadata(JOB_HOOK_METADATA_KEY, methodHandler) || '';
						const propertyMetadata = Reflect.getMetadata(ROUTE_ARGS_METADATA, metatype, methodName) || {};
						
						if (isJob) {
							job['hook'] ??= {
								methodName,
				  				propertyMetadata
							}
						}
				    });
					
					jobs.push(job);
				}
				
				return jobs;
			}

			const getControllers = (nestControllers) => {
				const controllers = {}
	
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
						const propertyMetadata = Reflect.getMetadata(ROUTE_ARGS_METADATA, metatype, methodName) || {};
						
						if (typeof httpMethodIndex === 'number') {
							const metaPath = controllerPath + path;
					
							controllers[metaPath] ??= {
								instance
				  			};
				  			controllers[metaPath][HTTP_METHODS[httpMethodIndex]] = {
				  				methodName,
				  				propertyMetadata
				  			};
						}
				    });
				}
				
				return controllers;
			}
			
			const bootstrap = async () => {
				const AppModule = module.exports?.['AppModule'] || exports['AppModule'];
				
				if (!AppModule) 
					throw new Error('AppModule is not exported. Please check your code and try again.');
				
				RuntimeModule.imports.push(AppModule)
				
				const app = await NestFactory.create(RuntimeModule);
				
				const discoveryService = app.get(DiscoveryService);
				const providers = discoveryService.getProviders();
				const nestControllers = discoveryService.getControllers();
				
				controllers = getControllers(nestControllers);
				extensions = getExtensions(providers);
				jobs = getJobs(providers);
				
				app.setGlobalPrefix('api');
				
				const config = new DocumentBuilder()
    				.setVersion('1.0.0')
    				.addServer('/api')
    				.build();
				const doc = SwaggerModule.createDocument(app, config);
				console.dir({doc}, { depth: null });
				await app.listen({ host: '127.0.0.1', port: 0 });
				
				const server = app.getHttpServer();
				const address = server.address();
				console.log('App is listening on port', address.port);
			}
			
			bootstrap()
		`;
	}

	private skipExtension(
		extMetadata: ExtensionMetadata,
		table: string,
	): boolean {
		const notSubscribe =
			extMetadata.subscribe?.length &&
			!extMetadata.subscribe.includes(table);

		const isException = extMetadata.excepts?.includes(table);

		return Boolean(notSubscribe || isException);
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
	extensions: (Record<
		HookTypeEnum,
		{ methodName: string; propertyMetadata: any }
	> & { instance: any; metadata: any })[];
	jobs: {
		instance: any;
		metadata: any;
		hook: { methodName: string; propertyMetadata: any };
	}[];

	[key: string]: any;
}
