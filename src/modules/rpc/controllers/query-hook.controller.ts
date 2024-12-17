import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import {
	getMetadataValues,
	getQueryOptions,
	IAfterQuery,
	IBeforeQuery,
} from '@suppa/proto-definitions';
import { ExtensionsService, THookName } from '../../../common';

const SERVICE = 'HookService';

@Controller()
export class QueryHookController {
	constructor(private readonly hookService: ExtensionsService) {}

	@GrpcMethod(SERVICE, 'BeforeQuery')
	async beforeQuery(
		data: IBeforeQuery,
		metadata: Metadata,
	): Promise<IBeforeQuery> {
		const options = getQueryOptions(metadata);
		const { hook } = getMetadataValues(metadata, ['hook']);

		const query = await this.hookService.beforeQuery(
			hook as THookName,
			JSON.parse(data.query),
			options,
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
		const options = getQueryOptions(metadata);
		const { hook } = getMetadataValues(metadata, ['hook']);

		const records = await this.hookService.afterQuery(
			hook as THookName,
			JSON.parse(data.records),
			options,
		);

		return {
			records: JSON.stringify(records),
		};
	}
}
