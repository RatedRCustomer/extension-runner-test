import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { BuilderService } from './builder.service';
import { workerData } from 'worker_threads';
import { AppEntity } from '../../database';
import { VirtualMachine } from '../vm';
import {
	HookTypeEnum,
	MethodTypeEnum,
	QueryManager,
	QueryOptions,
} from '@suppa/sdk';
import { AmqpApplicationsService } from '../../rabbitmq';

@Injectable()
export class VirtualMachineService implements OnModuleInit {
	private virtualMachine: VirtualMachine;

	constructor(
		private readonly builderService: BuilderService,
		private readonly amqpApplicationsService: AmqpApplicationsService,
	) {}

	async onModuleInit() {
		const { env: systemEnv, appEntity } = workerData;
		const currentDir = systemEnv.cwd as string;

		const bundle = await this.builderService.build(currentDir);
		const env = this.getAppEnvs(appEntity);

		this.virtualMachine = await this.createVirtualMachine(
			bundle.path,
			this.amqpApplicationsService,
			appEntity.schema,
			env,
		);
	}

	async callJob(
		jobName: string,
		options: QueryOptions,
	): Promise<any | any[]> {
		const handler = this.virtualMachine.getJobHook(jobName);

		const { tokenPayload, customData } = options;

		const manager = new QueryManager(this.amqpApplicationsService, {
			...options,
			entityName: 'not init',
		});

		const request = {
			manager,
			context: customData?.context,
			account: {
				id: tokenPayload.accountId,
			},
		};

		return handler(request);
	}

	async callHook(
		hook: HookTypeEnum,
		entityName: string,
		inputData: any | any[],
		options: QueryOptions,
	): Promise<any | any[]> {
		const handler = this.virtualMachine.getExtensionHook(hook, entityName);

		if (!handler) return inputData;

		const { tokenPayload, customData } = options;

		const manager = new QueryManager(this.amqpApplicationsService, {
			...options,
			entityName: 'not init',
		});
		const request = {
			manager,
			context: customData?.context,
			account: {
				id: tokenPayload.accountId,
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

		const { tokenPayload, traceId } = options;

		request.manager = new QueryManager(this.amqpApplicationsService, {
			tokenPayload: tokenPayload,
			traceId,
			entityName: 'not init',
		});
		request.account = {
			id: tokenPayload.accountId,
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
		applicationsService: AmqpApplicationsService,
		schema: string,
		env?: Record<string, any>,
	): Promise<VirtualMachine> {
		return VirtualMachine.create(
			indexPath,
			applicationsService,
			schema,
			env,
		);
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
