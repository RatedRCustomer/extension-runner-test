import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import {
	getMetadataValues,
	IRegisterAppReq,
	IReloadAppReq,
	IAccountPayload,
} from '@suppa/proto-definitions';
import { Empty } from 'google-protobuf/google/protobuf/empty_pb';
import { AppRunnerService } from '../../../common';

const SERVICE = 'RepositoryService';

@Controller()
export class RepositoryController {
	constructor(private readonly appRunnerService: AppRunnerService) {}

	@GrpcMethod(SERVICE, 'RegisterApp')
	async registerApp(
		data: IRegisterAppReq,
		metadata: Metadata,
	): Promise<Empty> {
		const { tokenPayload } = getMetadataValues(metadata, ['tokenPayload']);
		const account: IAccountPayload = JSON.parse(tokenPayload);
		const { tenant } = account;

		const app = await this.appRunnerService.createApp({
			...data,
			tenantId: tenant.id,
			schema: tenant.schema,
		});

		const vm = await this.appRunnerService.runApp(app);

		this.appRunnerService.registerApp(app, vm);

		return new Empty();
	}

	@GrpcMethod(SERVICE, 'ReloadApp')
	async reloadApp(data: IReloadAppReq, metadata: Metadata): Promise<Empty> {
		await this.appRunnerService.reloadApp(data.name);

		return new Empty();
	}

	@GrpcMethod(SERVICE, 'RemoveApp')
	async removeApp(data: IReloadAppReq, metadata: Metadata): Promise<Empty> {
		await this.appRunnerService.removeAppByName(data.name);

		return new Empty();
	}
}
