import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import { JobEntity, JobService } from '../../database';
import { AppRunnerService } from './app-runner.service';
import { GrpcUtil, Manager } from '@suppa/sdk';
import { credentials, loadPackageDefinition } from '@grpc/grpc-js';
import { entityBuilderDefinition } from '@suppa/proto-definitions';
import { entityBuilderConfig } from '../../../configs';

// @ts-ignore
const schedule = require('node-schedule');
const client = require('redis').createClient(),
	lock = require('redis-lock')(client);

@Injectable()
export class JobRunnerService implements OnApplicationBootstrap {
	private readonly grpcClient: GrpcUtil;

	constructor(
		private readonly jobService: JobService,
		private readonly appRunnerService: AppRunnerService,
	) {
		const gRPC = loadPackageDefinition(entityBuilderDefinition)
			.entity_data as any;
		const client = new gRPC.EntityDataService(
			entityBuilderConfig.url,
			credentials.createInsecure(),
		);

		this.grpcClient = new GrpcUtil({ client });
	}

	async onApplicationBootstrap(): Promise<void> {
		await client.connect();

		this.jobService.getAllActiveJobs().then((jobs) => {
			jobs.forEach((job) => {
				this.runJob(job);
			});
		});
	}

	async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		const createdJob = await this.jobService.createJob(entity);
		this.runJob(createdJob);
		return createdJob;
	}

	async updateJob(entity: Partial<JobEntity>): Promise<JobEntity> {
		const result = await this.jobService.updateJob(entity);

		console.log(result)
		// TODO LOGIC TO UPDATE SCHEDULER

		return result;
	}

	private async runJob(job: JobEntity) {
		const manager = new Manager(this.grpcClient, {
			schema: '',
		});

		const app = this.appRunnerService
			.getVMByTenantId(job.app.tenantId)
			.find(({ name }) => name === job.app.name);

		schedule.scheduleJob(job.name, job.interval, () => {
			app?.runJobHooks(job.name, {});
		});
	}
}
