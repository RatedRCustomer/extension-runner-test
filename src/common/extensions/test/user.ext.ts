import {
	Extension,
	Manager,
	OnEntitySelect,
	OperatorEnum,
	ComparatorEnum,
} from '@suppa/sdk';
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

		// const insertRes = await manager.insert<TaskEntity>('tasks', {
		// 	title: 'Extension test',
		// 	description: 'Extension test',
		// 	status: {
		// 		id: 4,
		// 	},
		// 	owner: {
		// 		id: account.accountId,
		// 	},
		// });
		// console.log(insertRes);
		//
		// const updateRes = await manager.update<TaskEntity>(
		// 	'tasks',
		// 	insertRes.id,
		// 	{
		// 		title: 'Extension update ' + new Date().toISOString(),
		// 	},
		// );
		//
		// console.log(updateRes);
		//
		// const selectRes = await manager.sudo.findOne<TaskEntity>('tasks', {
		// 	select: {
		// 		id: true,
		// 		title: true,
		// 		description: true,
		// 		owner: { id: true },
		// 		status: { value: true },
		// 	},
		// 	where: {
		// 		operator: OperatorEnum.And,
		// 		filters: [
		// 			{
		// 				field: 'id',
		// 				comparator: ComparatorEnum.Equal,
		// 				value: insertRes.id,
		// 			},
		// 		],
		// 	},
		// });

		// console.log(selectRes);

		return records;
	}
}
