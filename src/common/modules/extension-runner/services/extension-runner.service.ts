import { Injectable, OnModuleInit } from '@nestjs/common';
import { IAccountInfo } from '../types/metadata.type';
import { THookName } from '../types';
import { resolve } from 'node:path';
import { loadModules } from '../../../utils';
import {
	Extension,
	GrpcUtil,
	Manager,
	OnEntityInsert,
	OnEntitySelect,
	OnEntityUpdate,
} from '@suppa/sdk';
import {
	createMetadata,
	entityBuilderDefinition,
} from '@suppa/proto-definitions';
import { appConfig, entityBuilderConfig } from '../../../configs';

@Injectable()
export class ExtensionRunnerService implements OnModuleInit {
	extInstances: (Extension &
		(OnEntitySelect | OnEntityUpdate | OnEntityInsert))[] = [];

	constructor() {}

	async onModuleInit() {
		const baseDir = resolve(__dirname, '../../../extensions');

		const grpc = new GrpcUtil(
			entityBuilderConfig.url,
			entityBuilderDefinition,
			createMetadata({
				tokenPayload: JSON.stringify({
					appSecretKey: appConfig.secretKey,
					tenant: {
						schema: 'test2',
					},
				}),
			}),
		);
		const manager = new Manager(grpc);

		this.extInstances = (await loadModules(baseDir))
			.map((m) => new m(manager))
			.sort((inst1, inst2) => inst2.priority - inst1.priority);

		console.log(`Extensions:`, this.extInstances);
	}

	async beforeQuery<TQuery>(
		hook: THookName,
		table: string,
		query: TQuery,
		account: IAccountInfo,
	): Promise<TQuery> {
		console.log('===== Before ======', hook);
		const extInstances = this.extInstances.filter(
			(extInstance) => extInstance.table === table,
		);

		switch (hook) {
			case 'select': {
				for (const extInstance of extInstances) {
					if ('beforeSelect' in extInstance) {
						query = await extInstance.beforeSelect(query, account);
					}
				}
				break;
			}
			case 'update': {
				for (const extInstance of extInstances) {
					if ('beforeUpdate' in extInstance) {
						query = await extInstance.beforeUpdate(query, account);
					}
				}
				break;
			}
			case 'insert': {
				for (const extInstance of extInstances) {
					if ('beforeInsert' in extInstance) {
						query = await extInstance.beforeInsert(query, account);
					}
				}
				break;
			}
		}

		return query;
	}

	async afterQuery(
		hook: THookName,
		table: string,
		records: Record<string, any>[],
		account: IAccountInfo,
	): Promise<Record<string, any>[]> {
		console.log('===== After ======', hook);
		const extInstances = this.extInstances.filter(
			(extInstance) => extInstance.table === table,
		);

		switch (hook) {
			case 'select': {
				for (const extInstance of extInstances) {
					if ('afterSelect' in extInstance) {
						records = await extInstance.afterSelect(
							records,
							account,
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
							account,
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
							account,
						);
					}
				}
				break;
			}
		}

		return records;
	}
}
