import { Injectable } from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import { JobEntity, JobService } from '../../database';
import { AppRunnerService } from './app-runner.service';
import { QueryOptions } from '@suppa/proto-definitions';

@Injectable()
export class JobRunnerService {
	constructor(
		private readonly jobService: JobService,
		private readonly appRunnerService: AppRunnerService,
	) {}

	async createJob(
		entity: DeepPartial<JobEntity>,
		options: QueryOptions,
	): Promise<JobEntity> {
		const tenantId = options.tokenPayload.accountId;

		const job = await this.jobService.createJob(entity);

		console.log(job)

		const apps = this.appRunnerService.getVMByTenantId(tenantId);

		for (const app of apps) {
			console.log(app);
		}

		return job;
	}
}
