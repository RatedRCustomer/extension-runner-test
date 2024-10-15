import {
	ComparatorEnum,
	Extension,
	Manager,
	OnEntitySelect,
	OperatorEnum,
} from '@suppa/sdk';
import { IAccountPayload, ISelectReq } from '@suppa/proto-definitions';
import { TaskEntity } from './entities';

export class TaskExt extends Extension implements OnEntitySelect<TaskEntity> {
	table = 'tasks';

	async beforeSelect(
		query: ISelectReq,
		manager: Manager,
		account: IAccountPayload,
	): Promise<ISelectReq> {
		return query;
	}

	async afterSelect(
		records: TaskEntity[],
		manager: Manager,
		account: IAccountPayload,
	): Promise<TaskEntity[]> {
		const [firstTask] = records;
		const projectId = firstTask?.project?.id;

		if (!projectId) return records;

		new Promise<void>(async (resolve) => {
			const task = await manager.findOne<TaskEntity>('tasks', {
				select: {
					parent: { id: true },
				},
				where: {
					operator: OperatorEnum.And,
					filters: [
						{
							field: 'id',
							comparator: ComparatorEnum.Equal,
							value: firstTask.id,
						},
					],
				},
			});

			if (!task) return resolve();

			await manager.update<TaskEntity>('tasks', {
				fields: {
					project: {
						id: projectId,
					},
				},
				conditions: {
					operator: OperatorEnum.And,
					filters: [
						{
							field: 'parent.id',
							comparator: ComparatorEnum.Equal,
							value: task.parent.id,
						},
					],
				},
			});

			return resolve();
		});

		return records;
	}
}
