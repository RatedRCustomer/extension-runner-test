import { Injectable } from '@nestjs/common';
import { THookName } from '../types';
import { QueryOptions } from '@suppa/proto-definitions';
import { BaseEntity } from '@suppa/sdk';
import {
	Manager,
	OnEntityInsert,
	OnEntitySelect,
	OnEntityUpdate,
} from '@suppa/sdk';
import { ExtensionRunnerService } from './extension-runner.service';

@Injectable()
export class HookService {
	constructor(
		private readonly extensionRunnerService: ExtensionRunnerService,
	) {}

	async beforeQuery(
		hook: THookName,
		query: any,
		options: QueryOptions,
	): Promise<any> {
		const { table, tokenPayload, schema } = options;
		const extInstances = this.extensionRunnerService.extensions.filter(
			(extInstance) =>
				extInstance.table === table && extInstance.schema === schema,
		) as unknown as (OnEntitySelect | OnEntityUpdate | OnEntityInsert)[];

		if (!extInstances.length || !tokenPayload) return query;

		const manager = new Manager(this.extensionRunnerService.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
		});

		switch (hook) {
			case 'select': {
				for (const extInstance of extInstances) {
					if ('beforeSelect' in extInstance) {
						query = await extInstance.beforeSelect(
							query,
							manager,
							tokenPayload,
						);
					}
				}
				break;
			}
			case 'update': {
				for (const extInstance of extInstances) {
					if ('beforeUpdate' in extInstance) {
						query = await extInstance.beforeUpdate(
							query,
							manager,
							tokenPayload,
						);
					}
				}
				break;
			}
			case 'insert': {
				for (const extInstance of extInstances) {
					if ('beforeInsert' in extInstance) {
						query = await extInstance.beforeInsert(
							query,
							manager,
							tokenPayload,
						);
					}
				}
				break;
			}
			default:
				return query;
		}

		return query;
	}

	async afterQuery(
		hook: THookName,
		records: BaseEntity[],
		options: QueryOptions,
	): Promise<Record<string, any>[]> {
		const { table, tokenPayload, schema } = options;
		const extInstances = this.extensionRunnerService.extensions.filter(
			(extInstance) =>
				extInstance.table === table && extInstance.schema === schema,
		) as unknown as (OnEntitySelect | OnEntityUpdate | OnEntityInsert)[];

		if (!extInstances.length || !tokenPayload) return records;

		const manager = new Manager(this.extensionRunnerService.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
		});

		switch (hook) {
			case 'select': {
				for (const extInstance of extInstances) {
					if ('afterSelect' in extInstance) {
						records = await extInstance.afterSelect(
							records,
							manager,
							tokenPayload,
						);
					}
				}
				break;
			}
			case 'update': {
				for (const extInstance of extInstances) {
					if ('afterUpdate' in extInstance) {
						records = await extInstance.afterUpdate(
							records,
							manager,
							tokenPayload,
						);
					}
				}
				break;
			}
			case 'insert': {
				for (const extInstance of extInstances) {
					if ('afterInsert' in extInstance) {
						records = await extInstance.afterInsert(
							records,
							manager,
							tokenPayload,
						);
					}
				}
				break;
			}
			default:
				return records;
		}

		return records;
	}
}
