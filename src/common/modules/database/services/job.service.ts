import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JobEntity } from '../entities';
import { DeepPartial, IsNull, Repository, UpdateResult } from 'typeorm';

@Injectable()
export class JobService {
	constructor(
		@InjectRepository(JobEntity)
		private readonly appRepository: Repository<JobEntity>,
	) {}

	public async getNotRemovedJobs(): Promise<JobEntity[]> {
		return this.appRepository.find({
			relations: ['app'],
			select: {
				app: {
					id: true,
				},
			},
			where: {
				deletedAt: IsNull(),
			},
		});
	}

	public async getAllActiveJobs(): Promise<JobEntity[]> {
		return this.appRepository.find({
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
				deletedAt: IsNull(),
			},
		});
	}

	public async getJobById(jobId: number): Promise<JobEntity> {
		const job = await this.appRepository.findOne({
			relations: ['app'],
			select: {
				app: {
					name: true,
					tenantId: true,
					schema: true,
				},
			},
			where: {
				id: jobId,
			},
		});

		if (!job)
			throw new BadRequestException(`Job "${jobId}" does not exist`);

		return job;
	}

	public async updateJob(job: Partial<JobEntity>): Promise<JobEntity> {
		return this.appRepository.save(job);
	}

	public async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		const result = await this.appRepository.save(entity);

		return this.getJobById(result.id);
	}

	public async removeJobById(jobId: number): Promise<UpdateResult> {
		return this.appRepository.softDelete({ id: jobId });
	}
}
