import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import {
	getMetadataValues, getQueryOptions, IAccountPayload,
	IRegisterJobReq,
	IRegisterJobRes,
	IRemoveJobReq,
	IUpdateJobReq,
	IUpdateJobRes,
} from '@suppa/proto-definitions';
import { firstValueFrom, of } from 'rxjs';
import { Empty } from 'google-protobuf/google/protobuf/empty_pb';
import { JobRunnerService } from '../../../common/modules/extension-runner/services/job-runner.service';
import { Metadata } from '@grpc/grpc-js';

const SERVICE = 'JobService';

@Controller()
export class JobController {
	constructor(private readonly jobRunnerService: JobRunnerService) {}

	@GrpcMethod(SERVICE, 'RegisterJob')
	async registerJob(
		data: IRegisterJobReq,
		metadata: Metadata,
	): Promise<IRegisterJobRes> {
		const options = getQueryOptions(metadata);
		console.log("REGISTER JOB------")
		return this.jobRunnerService.createJob(data, options);
	}

	@GrpcMethod(SERVICE, 'UpdateJob')
	async updateJob(data: IUpdateJobReq): Promise<IUpdateJobRes> {
		console.log('UPDATE:', data);
		return await firstValueFrom(of({ id: 10 }));
	}

	@GrpcMethod(SERVICE, 'RemoveJob')
	async removeJob(data: IRemoveJobReq): Promise<Empty> {
		console.log('REMOVE:', data);
		return new Empty();
	}
}
