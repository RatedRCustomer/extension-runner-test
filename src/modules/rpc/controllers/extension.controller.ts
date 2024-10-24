import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import {
	getMetadataValues,
	getQueryOptions,
	IAfterQuery,
	IBeforeQuery,
} from '@suppa/proto-definitions';

const SERVICE = 'ExtensionService';

@Controller()
export class ExtensionController {
	constructor() {}

	// @GrpcMethod(SERVICE, 'BeforeQuery')
	// async beforeQuery(data: IBeforeQuery, metadata: Metadata): Promise<void> {}
	//
	// @GrpcMethod(SERVICE, 'AfterQuery')
	// async afterQuery(data: IAfterQuery, metadata: Metadata): Promise<void> {}
}
