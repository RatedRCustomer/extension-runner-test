import { Extension, Manager, OnEntitySelect, OperatorEnum } from '@suppa/sdk';
import { Logger } from '@nestjs/common';

export class UserExt
	extends Extension<{ id: number; title: string; [key: string]: any }>
	implements OnEntitySelect
{
	name = 'User Ext 1';
	table = 'users';

	constructor(manager: Manager<{ id: number; title: string }>) {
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

		// const res = await this.manager.find('tasks', {
		// 	select: { id: true, title: true, owner: { id: true } },
		// 	limit: 100,
		// });
		// console.log(res);

		return records;
	}
}
