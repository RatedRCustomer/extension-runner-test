import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JobEntity } from '../entities';
import { DeepPartial, IsNull, Repository, UpdateResult } from 'typeorm';

@Injectable()
export class JobService {
	constructor(
		@InjectRepository(JobEntity)
		private readonly jobRepository: Repository<JobEntity>,
	) {}

	public async getNotRemovedJobs(tenantId: number): Promise<JobEntity[]> {
		return this.jobRepository.find({
			relations: ['app'],
			select: {
				app: {
					id: true,
					tenantId: true,
				},
			},
			where: {
				app: {
					tenantId,
				},
				deletedAt: IsNull(),
			},
		});
	}

	public async getAllActiveJobs(): Promise<JobEntity[]> {
		return this.jobRepository.find({
			relations: ['app'],
			select: {
				app: {
					id: true,
					name: true,
					tenantId: true,
					schema: true,
				},
			},
			where: {
				enabled: true,
				deletedAt: IsNull(),
			},
		});
	}

	public async getJobById(jobId: number): Promise<JobEntity | null> {
		return this.jobRepository.findOne({
			relations: ['app'],
			select: {
				app: {
					id: true,
					name: true,
					tenantId: true,
					schema: true,
				},
			},
			where: {
				id: jobId,
			},
		});
	}

	public async getJobByIdOrError(jobId: number): Promise<JobEntity> {
		const job = await this.getJobById(jobId);

		if (!job)
			throw new BadRequestException(`Job "${jobId}" does not exist`);

		return job;
	}

	public async updateJob(job: Partial<JobEntity>): Promise<JobEntity> {
		return this.jobRepository.save(job);
	}

	public async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		const result = await this.jobRepository.save(entity);

		return this.getJobByIdOrError(result.id);
	}

	public async removeJobById(jobId: number): Promise<UpdateResult> {
		return this.jobRepository.softDelete({ id: jobId });
	}
}
