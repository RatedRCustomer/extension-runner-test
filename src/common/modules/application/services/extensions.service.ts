import { Injectable } from '@nestjs/common';
import { HookName } from '../types';
import { QueryOptions } from '@suppa/proto-definitions';
import { BaseEntity, HookTypeEnum, QueryManager } from '@suppa/sdk';
import { ApplicationService } from './application.service';

@Injectable()
export class ExtensionsService {
	constructor(private readonly applicationService: ApplicationService) {}

	async beforeQuery(
		hook: HookName,
		query: any,
		options: QueryOptions,
	): Promise<any> {
		const { table, tokenPayload, schema, traceId } = options;

		const accountId = tokenPayload.accountId;
		const manager = new QueryManager(this.applicationService.grpcClient, {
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

		// const apps = this.appRunnerService.getVMByTenantId(
		// 	tokenPayload.tenant.id,
		// );
		//
		// for (const app of apps) {
		// 	const hook = app.getExtensionHook(methodName, table);
		//
		// 	query = await hook(query, {
		// 		manager,
		// 		account: { id: accountId, username: tokenPayload.username },
		// 	});
		// }

		return query;
	}

	async afterQuery(
		hook: HookName,
		result: BaseEntity[],
		options: QueryOptions,
	): Promise<BaseEntity[]> {
		const { table, tokenPayload, schema, traceId } = options;

		const manager = new QueryManager(this.applicationService.grpcClient, {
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

		// const apps = this.appRunnerService.getVMByTenantId(
		// 	tokenPayload.tenant.id,
		// );
		//
		// for (const app of apps) {
		// 	const hook = app.getExtensionHook(methodName, table);
		//
		// 	result = await hook(result, {
		// 		result,
		// 		manager,
		// 		account: {
		// 			id: tokenPayload.accountId,
		// 			username: tokenPayload.username,
		// 		},
		// 	});
		// }

		return result;
	}
}
