import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import {
	IRegisterJobReq,
	IRegisterJobRes,
	IRemoveJobReq,
	IUpdateJobReq,
	IUpdateJobRes,
} from '@suppa/proto-definitions';
import { firstValueFrom, of } from 'rxjs';
import { Empty } from 'google-protobuf/google/protobuf/empty_pb';
import { JobRunnerService } from '../../../common/modules/extension-runner/services/job-runner.service';

const SERVICE = 'JobService';

@Controller()
export class JobController {
	constructor(private readonly jobRunnerService: JobRunnerService) {}

	@GrpcMethod(SERVICE, 'RegisterJob')
	async registerJob(data: IRegisterJobReq): Promise<IRegisterJobRes> {
		return this.jobRunnerService.createJob(data);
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
