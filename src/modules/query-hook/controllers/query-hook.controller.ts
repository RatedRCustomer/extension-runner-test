import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import {
	getMetadataValues,
	IAfterQuery,
	IBeforeQuery,
} from '@suppa/proto-definitions';
import { ExtensionRunnerService, THookName } from '../../../common';

const SERVICE = 'HookService';

@Controller()
export class QueryHookController {
	constructor(
		private readonly extensionRunnerService: ExtensionRunnerService,
	) {}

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

		console.time('BeforeQuery');
		const query = await this.extensionRunnerService.beforeQuery(
			hook as THookName,
			tableName,
			JSON.parse(data.query),
			JSON.parse(tokenPayload),
		);
		console.timeEnd('BeforeQuery');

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

		console.time('AfterQuery');
		const records = await this.extensionRunnerService.afterQuery(
			hook as THookName,
			tableName,
			JSON.parse(data.records),
			JSON.parse(tokenPayload),
		);
		console.timeEnd('AfterQuery');

		return {
			records: JSON.stringify(records),
		};
	}
}
