import { Injectable } from '@nestjs/common';
import { THookName } from '../types';
import {
	entityBuilderDefinition,
	QueryOptions,
} from '@suppa/proto-definitions';
import { BaseEntity, GrpcUtil, HookTypeEnum, QueryManager } from '@suppa/sdk';
import { AppRunnerService } from './app-runner.service';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';
import { entityBuilderConfig } from '../../../configs';

@Injectable()
export class ExtensionsService {
	private readonly grpcClient: GrpcUtil;

	constructor(private readonly appRunnerService: AppRunnerService) {
		const gRPC = loadPackageDefinition(entityBuilderDefinition)
			.entity_data as any;
		const client = new gRPC.EntityDataService(
			entityBuilderConfig.url,
			credentials.createInsecure(),
		);

		this.grpcClient = new GrpcUtil({ client });
	}

	async beforeQuery(
		hook: THookName,
		query: any,
		options: QueryOptions,
	): Promise<any> {
		const { table, tokenPayload, schema, traceId } = options;

		const accountId = tokenPayload.accountId;
		const manager = new QueryManager(this.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
			traceId,
		});

		const methodName =
			hook === 'select'
				? HookTypeEnum.BeforeSelect
				: hook === 'insert'
					? HookTypeEnum.BeforeInsert
					: HookTypeEnum.BeforeUpdate;

		const apps = this.appRunnerService.getVMByTenantId(
			tokenPayload.tenant.id,
		);

		for (const app of apps) {
			const hook = app.getExtensionHook(methodName, table);

			query = await hook(query, {
				manager,
				account: { id: accountId, username: tokenPayload.username },
			});
		}

		return query;
	}

	async afterQuery(
		hook: THookName,
		result: BaseEntity[],
		options: QueryOptions,
	): Promise<BaseEntity[]> {
		const { table, tokenPayload, schema, traceId } = options;

		const manager = new QueryManager(this.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
			traceId,
		});

		const methodName =
			hook === 'select'
				? HookTypeEnum.AfterSelect
				: hook === 'insert'
					? HookTypeEnum.AfterInsert
					: HookTypeEnum.AfterUpdate;

		const apps = this.appRunnerService.getVMByTenantId(
			tokenPayload.tenant.id,
		);

		for (const app of apps) {
			const hook = app.getExtensionHook(methodName, table);

			result = await hook(result, {
				result,
				manager,
				account: {
					id: tokenPayload.accountId,
					username: tokenPayload.username,
				},
			});
		}

		return result;
	}
}
