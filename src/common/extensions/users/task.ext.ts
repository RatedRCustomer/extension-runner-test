import { Extension, Manager, OnEntitySelect } from '@suppa/sdk';
import { Logger } from '@nestjs/common';

export class TaskExt
	extends Extension<{ id: number }>
	implements OnEntitySelect
{
	name = 'Task Ext 1';
	table = 'tasks';

	constructor(manager: Manager<{ id: number; s: number }>) {
		super(manager);
	}

	async beforeSelect<TQuery = unknown>(
		query: TQuery,
		accountInfo: unknown,
	): Promise<TQuery> {
		Logger.debug(`${this.name}: "${this.table}"`, 'BeforeSelect');

		return query;
	}

	async afterSelect<TRecord = Record<string, any>>(
		records: TRecord[],
		accountInfo: any,
	): Promise<TRecord[]> {
		Logger.debug(`${this.name}: "${this.table}"`, 'AfterSelect');

		// if (accountInfo.accountId === 1) {
		// 	return [];
		// }

		return records;
	}
}
