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
		const { table, tokenPayload } = options;

		const methodName =
			hook === 'select'
				? HookTypeEnum.BeforeSelect
				: hook === 'insert'
					? HookTypeEnum.BeforeInsert
					: HookTypeEnum.BeforeUpdate;

		const applications = this.applicationService.getApplicationsByTenantId(
			tokenPayload.tenant.id,
		);

		for (const app of applications) {
			query = await app.callHook(methodName, table, query, options);
		}

		return query;
	}

	async afterQuery(
		hook: HookName,
		result: BaseEntity[],
		options: QueryOptions,
	): Promise<BaseEntity[]> {
		const { table, tokenPayload } = options;

		const methodName =
			hook === 'select'
				? HookTypeEnum.AfterSelect
				: hook === 'insert'
					? HookTypeEnum.AfterInsert
					: HookTypeEnum.AfterUpdate;

		const applications = this.applicationService.getApplicationsByTenantId(
			tokenPayload.tenant.id,
		);

		for (const app of applications) {
			result = await app.callHook(methodName, table, result, options);
		}

		return result;
	}
}
