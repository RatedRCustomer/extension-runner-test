import { Injectable, OnModuleInit } from '@nestjs/common';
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
	entityBuilderDefinition,
	QueryOptions,
} from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../../configs';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';

@Injectable()
export class ExtensionRunnerService implements OnModuleInit {
	extInstances: (Extension &
		(OnEntitySelect | OnEntityUpdate | OnEntityInsert))[] = [];
	grpc: GrpcUtil;

	constructor() {}

	async onModuleInit() {
		const baseDir = resolve(__dirname, '../../../extensions');

		const gRPC = loadPackageDefinition(entityBuilderDefinition)
			.entity_data as any;
		const client = new gRPC.EntityDataService(
			entityBuilderConfig.url,
			credentials.createInsecure(),
		);

		this.grpc = new GrpcUtil({
			client,
			metadata: {
				schema: 'test2',
			},
		});

		this.extInstances = (await loadModules(baseDir))
			.map((m) => new m())
			.sort((inst1, inst2) => inst2.priority - inst1.priority);

		console.log(
			`Extensions:`,
			this.extInstances.map((i) => i.table),
		);
	}

	async beforeQuery(
		hook: THookName,
		query: any,
		options: QueryOptions,
	): Promise<any> {
		const { table, tokenPayload, schema } = options;
		const extInstances = this.extInstances.filter(
			(extInstance) => extInstance.table === table,
		);
		if (!extInstances.length || !tokenPayload) return query;

		const manager = new Manager(this.grpc, {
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
		records: Record<string, any>[],
		options: QueryOptions,
	): Promise<Record<string, any>[]> {
		const { table, tokenPayload, schema } = options;
		const extInstances = this.extInstances.filter(
			(extInstance) => extInstance.table === table,
		);
		if (!extInstances.length || !tokenPayload) return records;

		const manager = new Manager(this.grpc, {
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
