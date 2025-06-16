import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { BuilderService } from './builder.service';
import { workerData } from 'worker_threads';
import { AppEntity } from '../../database';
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
	QueryOptions,
} from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../../configs';

@Injectable()
export class VirtualMachineService implements OnModuleInit {
	private virtualMachine: VirtualMachine;
	private readonly grpcClient: GrpcUtil;

	constructor(private readonly builderService: BuilderService) {
		const gRPC = loadPackageDefinition(entityBuilderDefinition)
			.entity_data as any;

		const channelOptions = {
			'grpc.service_config': JSON.stringify({
				loadBalancingConfig: [{ round_robin: {} }],
				retryPolicy: [
					{
						maxAttempts: 5,
						initialBackoff: '0.1s',
						maxBackoff: '1s',
						backoffMultiplier: 2,
					},
				],
			}),
			'grpc.lb_policy_name': 'round_robin',
			'grpc.enable_retries': true,
			'grpc.dns_min_time_between_resolutions_ms': 500,
		};

		const client = new gRPC.EntityDataService(
			entityBuilderConfig.url,
			credentials.createInsecure(),
			channelOptions,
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
			customData: JSON.stringify(options.customData || {}),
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
}
