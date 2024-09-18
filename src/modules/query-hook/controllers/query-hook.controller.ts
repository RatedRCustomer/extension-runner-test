import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import {
	getMetadataValues,
	IAfterQuery,
	IBeforeQuery,
} from '@suppa/proto-definitions';
import { HookService } from '../../../common/modules/hook/services';
import { THookName } from '../../../common/modules/hook/types';

const SERVICE = 'HookService';

@Controller()
export class QueryHookController {
	constructor(private readonly hookService: HookService) {}

	@GrpcMethod(SERVICE, 'BeforeQuery')
	async beforeQuery(
		data: IBeforeQuery,
		metadata: Metadata,
	): Promise<IBeforeQuery> {
		const { tableName, hook, tokenPayload } = getMetadataValues(metadata, [
			'tableName',
			'hook',
			'tokenPayload',
		]);

		const query = await this.hookService.beforeQuery(
			hook as THookName,
			tableName,
			JSON.parse(data.query),
			JSON.parse(tokenPayload),
		);

		return {
			query: JSON.stringify(query),
		};
	}

	@GrpcMethod(SERVICE, 'AfterQuery')
	async afterQuery(
		data: IAfterQuery,
		metadata: Metadata,
	): Promise<IAfterQuery> {
		const { tableName, hook, tokenPayload } = getMetadataValues(metadata, [
			'tableName',
			'hook',
			'tokenPayload',
		]);

		const records = await this.hookService.afterQuery(
			hook as THookName,
			tableName,
			JSON.parse(data.records),
			JSON.parse(tokenPayload),
		);

		return {
			records: JSON.stringify(records),
		};
	}
}
