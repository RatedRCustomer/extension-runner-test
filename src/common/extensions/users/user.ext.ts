import { Extension, Manager, OnEntitySelect, OperatorEnum } from '@suppa/sdk';
import { Logger } from '@nestjs/common';
import { TaskEntity } from './entities';
import { ISelectReq, IAccountPayload } from '@suppa/proto-definitions';

export class UserExt extends Extension implements OnEntitySelect {
	name = 'User Ext 1';
	table = 'users';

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

		// const res = await manager.find<TaskEntity>('tasks', {
		// 	select: { id: true, title: true, owner: { id: true } },
		// 	limit: 5,
		// });
		//
		// console.log(res);

		return records;
	}
}
