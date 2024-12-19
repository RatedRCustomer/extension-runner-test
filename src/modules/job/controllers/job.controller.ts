import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import {
	IForceExecuteJobReq,
	IGetJobsRes,
	IRegisterJobReq,
	IRegisterJobRes,
	IRemoveJobReq,
	IUpdateJobReq,
	IUpdateJobRes,
} from '@suppa/proto-definitions';
import { Empty } from 'google-protobuf/google/protobuf/empty_pb';
import { JobRunnerService } from '../../../common';

const SERVICE = 'JobService';

@Controller()
export class JobController {
	constructor(private readonly jobRunnerService: JobRunnerService) {}

	@GrpcMethod(SERVICE, 'GetJobs')
	async getJobs(): Promise<IGetJobsRes> {
		const result = await this.jobRunnerService.getJobs();
		return {
			jobs: result.map(
				({ name, app, id, interval, enabled, lastStart }) => ({
					id,
					name,
					interval,
					appId: app.id,
					enabled: enabled,
					lastStart: lastStart,
				}),
			),
		};
	}

	@GrpcMethod(SERVICE, 'ForceExecuteJob')
	async forceExecuteJob(data: IForceExecuteJobReq): Promise<Empty> {
		void this.jobRunnerService.forceExecuteJob(data.name);
		return new Empty();
	}

	@GrpcMethod(SERVICE, 'RegisterJob')
	async registerJob(data: IRegisterJobReq): Promise<IRegisterJobRes> {
		const { name, interval, enabled, appId } = data;

		return this.jobRunnerService.createJob({
			name,
			interval,
			app: {
				id: appId,
			},
			enabled,
		});
	}

	@GrpcMethod(SERVICE, 'UpdateJob')
	async updateJob(data: IUpdateJobReq): Promise<IUpdateJobRes> {
		return this.jobRunnerService.updateJob(data);
	}

	@GrpcMethod(SERVICE, 'RemoveJob')
	async removeJob(data: IRemoveJobReq): Promise<Empty> {
		await this.jobRunnerService.removeJobByName(data.name);
		return new Empty();
	}
}
