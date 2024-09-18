import { Injectable } from '@nestjs/common';
import {
	TAfterQueryHook,
	TAfterQueryHooks,
	TBeforeQueryHook,
	TBeforeQueryHooks,
	THookName,
} from '../types';
import { IAccountInfo } from '../types/metadata.type';

@Injectable()
export class HookService {
	private readonly beforeQueryHooks: TBeforeQueryHooks = {} as any;
	private readonly afterQueryHooks: TAfterQueryHooks = {} as any;

	async beforeQuery<TQuery>(
		hook: THookName,
		tableName: string,
		query: TQuery,
		accountInfo: IAccountInfo,
	): Promise<TQuery> {
		const handlers = this.beforeQueryHooks[hook];

		if (handlers)
			for (const handler of handlers) {
				query = await handler(tableName, query, accountInfo);
			}

		return query;
	}

	async afterQuery(
		hook: THookName,
		tableName: string,
		records: Record<string, any>[],
		accountInfo: IAccountInfo,
	): Promise<Record<string, any>[]> {
		const handlers = this.afterQueryHooks[hook];

		if (handlers)
			for (const handler of handlers) {
				records = await handler(tableName, records, accountInfo);
			}

		return records;
	}

	subscribeBeforeQuery(hook: THookName, method: TBeforeQueryHook) {
		const hooks = this.beforeQueryHooks[hook];

		if (hooks) hooks.push(method);
		else this.beforeQueryHooks[hook] ??= [method];
	}

	subscribeAfterQuery(hook: THookName, method: TAfterQueryHook) {
		const hooks = this.afterQueryHooks[hook];

		if (hooks) hooks.push(method);
		else this.afterQueryHooks[hook] ??= [method];
	}
}
