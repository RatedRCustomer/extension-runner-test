import { Extension, OnEntitySelect } from '@suppa/sdk';
import { Logger } from '@nestjs/common';

export class UserExt extends Extension implements OnEntitySelect {
	name = 'User Ext 1';

	constructor() {
		super('users');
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
