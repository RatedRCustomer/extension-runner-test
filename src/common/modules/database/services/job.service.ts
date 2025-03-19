import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JobEntity } from '../entities';
import { DeepPartial, Repository, UpdateResult } from 'typeorm';
import { JobExtended } from '../../application/types/jobs.type';
import { REDIS_KEY } from '../types';

@Injectable()
export class JobService {
	constructor(
		@InjectRepository(JobEntity)
		private readonly jobRepository: Repository<JobEntity>,
	) {}

	async getJobsByTenantId(tenantId: number): Promise<JobEntity[]> {
		return this.jobRepository.find({
			relations: ['app'],
			select: {
				id: true,
				name: true,
				interval: true,
				enabled: true,
				app: {
					id: true,
				},
			},
			where: {
				app: {
					tenantId,
				},
			},
		});
	}

	async getAllActiveJobs(): Promise<JobEntity[]> {
		return this.jobRepository.find({
			relations: ['app'],
			select: {
				app: {
					name: true,
					tenantId: true,
					schema: true,
				},
			},
			where: {
				enabled: true,
			},
		});
	}

	async getJobById(jobId: number): Promise<JobEntity | null> {
		return this.jobRepository.findOne({
			relations: ['app'],
			select: {
				id: true,
				name: true,
				interval: true,
				enabled: true,
				app: {
					id: true,
					name: true,
					schema: true,
					tenantId: true,
				},
				updatedAt: true,
			},
			where: {
				id: jobId,
			},
		});
	}

	async getJobByIdOrError(jobId: number): Promise<JobEntity> {
		const job = await this.getJobById(jobId);

		if (!job)
			throw new BadRequestException(`Job "${jobId}" does not exist`);

		return job;
	}

	async updateJob(entity: Partial<JobEntity>): Promise<JobEntity> {
		const updatedEntity = await this.jobRepository.save(entity, {
			reload: true,
		});

		if (updatedEntity.updatedAt)
			return this.getJobByIdOrError(updatedEntity.id);

		return updatedEntity;
	}

	async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		const createdEntity = await this.jobRepository.save(entity, {
			reload: true,
		});

		return this.getJobByIdOrError(createdEntity.id);
	}

	async removeJobById(jobId: number): Promise<UpdateResult> {
		return this.jobRepository.softDelete({ id: jobId });
	}
}
