import {
	Injectable,
	NotFoundException,
	OnModuleDestroy,
	OnModuleInit,
} from '@nestjs/common';
import { BuilderService } from './builder.service';
import { workerData } from 'worker_threads';
import { AppEntity, JobEntity } from '../../database';
import { VirtualMachine } from '../vm';
import {
	GrpcUtil,
	HookTypeEnum,
	MethodTypeEnum,
	QueryManager,
} from '@suppa/sdk';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';
import {
	entityBuilderDefinition,
	IAccountPayload,
	QueryOptions,
} from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../../configs';
import {
	scheduledJobs,
	rescheduleJob,
	scheduleJob,
	gracefulShutdown,
	cancelJob,
	Job,
} from 'node-schedule';

@Injectable()
export class VirtualMachineService implements OnModuleInit, OnModuleDestroy {
	private virtualMachine: VirtualMachine;
	private readonly grpcClient: GrpcUtil;

	constructor(private readonly builderService: BuilderService) {
		const gRPC = loadPackageDefinition(entityBuilderDefinition)
			.entity_data as any;
		const client = new gRPC.EntityDataService(
			entityBuilderConfig.url,
			credentials.createInsecure(),
		);

		this.grpcClient = new GrpcUtil({ client });
	}

	async onModuleInit() {
		const { env: systemEnv, appEntity } = workerData;
		const currentDir = systemEnv.cwd as string;

		const bundle = await this.builderService.build(currentDir);
		const env = this.getAppEnvs(appEntity);

		this.virtualMachine = await this.createVirtualMachine(bundle.path, env);
	}

	async onModuleDestroy() {
		await gracefulShutdown();
	}

	scheduleJob(jobEntity: JobEntity, accountPayload: IAccountPayload): void {
		const jobId = jobEntity.id.toString();
		const { name, interval, app } = jobEntity;

		const hook = this.virtualMachine.getJobHook(name);

		const manager = new QueryManager(this.grpcClient, {
			tokenPayload: JSON.stringify(accountPayload),
			schema: app.schema,
		});

		if (this.isScheduledJob(jobId)) {
			console.log('rescheduleJob:', jobId);

			rescheduleJob(jobId, interval);
		} else {
			console.log('scheduleJob:', jobId);

			scheduleJob(jobId, interval, async () => {
				// const date = new Date();
				// const duration = this.getLockTimeout(date, jobId);
				//
				// await this.lock.lock(jobId, duration, () => {
				// 	Logger.log(`Run job "${jobId}"`);
				// 	this.redisService.hSet(
				// 		REDIS_KEY.JOBS_LAST_START,
				// 		jobName,
				// 		date.toISOString(),
				// 	);
				// });
				void hook({ manager });
			});
		}
	}

	cancelJob(jobId: number | string): void {
		console.log('cancelJob:', jobId);

		cancelJob(jobId.toString());
	}

	async callHook(
		hook: HookTypeEnum,
		table: string,
		inputData: any | any[],
		options: QueryOptions,
	): Promise<any | any[]> {
		const handler = this.virtualMachine.getExtensionHook(hook, table);

		if (!handler) return inputData;

		const { tokenPayload, schema, traceId } = options;

		const manager = new QueryManager(this.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
			traceId,
		});
		const request = {
			manager,
			account: {
				id: tokenPayload.accountId,
				username: tokenPayload.username,
			},
		};

		return handler(inputData, request);
	}

	async callControllerMethod(
		method: MethodTypeEnum,
		path: string,
		request: any,
		options: QueryOptions,
	): Promise<any> {
		const handler = this.virtualMachine.getControllerHook(method, path);

		if (!handler)
			throw new NotFoundException(
				`Method ${method}: "${path}" is not implemented`,
			);

		const { tokenPayload, schema, traceId } = options;

		request.manager = new QueryManager(this.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
			traceId,
		});
		request.account = {
			id: tokenPayload.accountId,
			username: tokenPayload.username,
		};

		return handler(request);
	}

	async hasController(
		method: MethodTypeEnum,
		path: string,
	): Promise<boolean> {
		return this.virtualMachine.hasController(method, path);
	}

	private getLockTimeout(startTime: Date, jobId: string): number {
		const jobInvocation = this.getJobById(jobId).nextInvocation();

		return jobInvocation.getTime() - startTime.getTime();
	}

	private async createVirtualMachine(
		indexPath: string,
		env?: Record<string, any>,
	): Promise<VirtualMachine> {
		return VirtualMachine.create(indexPath, env);
	}

	private getAppEnvs(appEntity: AppEntity): Record<string, unknown> {
		return (appEntity as AppEntity).envs?.reduce(
			(obj: Record<string, unknown>, item) => {
				obj[item.key] = item.value;

				return obj;
			},
			{},
		);
	}

	isScheduledJob(id: string): boolean {
		return !!this.getJobById(id);
	}

	getJobById(id: string): Job {
		return scheduledJobs[id];
	}
}
