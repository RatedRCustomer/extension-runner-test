import { Injectable } from '@nestjs/common';
import { THookName } from '../types';
import {
	entityBuilderDefinition,
	QueryOptions,
} from '@suppa/proto-definitions';
import { BaseEntity, GrpcUtil } from '@suppa/sdk';
import { Manager } from '@suppa/sdk';
import { AppRunnerService } from './app-runner.service';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';
import { entityBuilderConfig } from '../../../configs';

@Injectable()
export class HookService {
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

		const manager = new Manager(this.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
			traceId,
		});

		const methodName =
			hook === 'select'
				? 'beforeSelect'
				: hook === 'insert'
					? 'beforeInsert'
					: 'beforeUpdate';

		const apps = this.appRunnerService.getVMByTenantId(
			tokenPayload?.accountId as number,
		);

		for (const app of apps) {
			query = await app[methodName](table, query, manager, tokenPayload);
		}

		return query;
	}

	async afterQuery(
		hook: THookName,
		records: BaseEntity[],
		options: QueryOptions,
	): Promise<BaseEntity[]> {
		const { table, tokenPayload, schema, traceId } = options;

		const manager = new Manager(this.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
			traceId,
		});

		const methodName =
			hook === 'select'
				? 'afterSelect'
				: hook === 'insert'
					? 'afterInsert'
					: 'afterUpdate';

		const apps = this.appRunnerService.getVMByTenantId(
			tokenPayload?.accountId as number,
		);

		for (const app of apps) {
			// @ts-ignore
			records = await app[methodName](
				table,
				records,
				manager,
				tokenPayload,
			);
		}

		return records;
	}
}
