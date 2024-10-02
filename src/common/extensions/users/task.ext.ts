import { Extension, Manager, OnEntitySelect } from '@suppa/sdk';
import { Logger } from '@nestjs/common';
import { ISelectReq, IAccountPayload } from '@suppa/proto-definitions';

export class TaskExt extends Extension implements OnEntitySelect {
	name = 'Task Ext 1';
	table = 'tasks';

	async beforeSelect(
		query: ISelectReq,
		manager: Manager,
		account: IAccountPayload,
	): Promise<ISelectReq> {
		Logger.debug(`${this.name}: "${this.table}"`, 'BeforeSelect');

		return query;
	}

	async afterSelect<TRecord = Record<string, any>>(
		records: TRecord[],
		manager: Manager,
		account: IAccountPayload,
	): Promise<TRecord[]> {
		Logger.debug(`${this.name}: "${this.table}"`, 'AfterSelect');

		return records;
	}
}
