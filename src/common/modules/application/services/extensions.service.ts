import { Injectable } from '@nestjs/common';
import { afterHookToFuncMap, beforeHookToFuncMap, HookName } from '../types';
import { BaseEntity, QueryOptions } from '@suppa/sdk';
import { ApplicationService } from './application.service';

@Injectable()
export class ExtensionsService {
	constructor(private readonly applicationService: ApplicationService) {}

	async beforeQuery(
		hook: HookName,
		query: any,
		options: QueryOptions,
	): Promise<any> {
		const { entityName, tokenPayload } = options;
		const schema = tokenPayload.tenant.schema;
		const methodName = beforeHookToFuncMap[hook];

		const applications =
			this.applicationService.getApplicationsBySchema(schema);

		for (const app of applications) {
			query = await app.callHook(methodName, entityName, query, options);
		}

		return query;
	}

	async afterQuery(
		hook: HookName,
		result: BaseEntity[],
		options: QueryOptions,
	): Promise<BaseEntity[]> {
		const { entityName, tokenPayload } = options;
		const schema = tokenPayload.tenant.schema;
		const methodName = afterHookToFuncMap[hook];

		const applications =
			this.applicationService.getApplicationsBySchema(schema);

		for (const app of applications) {
			result = await app.callHook(
				methodName,
				entityName,
				result,
				options,
			);
		}

		return result;
	}
}
