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

	public async getNotDeletedJobs(): Promise<JobEntity[]> {
		return this.appRepository.find({
			where: {
				deletedAt: IsNull(),
			},
		});
	}

	public async getAllActiveJobs(): Promise<JobEntity[]> {
		return this.appRepository.find({
			relations: ['app'],
			where: {
				enabled: true,
				deletedAt: IsNull(),
			},
		});
	}

	public async getJobByName(name: string): Promise<JobEntity | null> {
		return this.appRepository.findOne({
			relations: ['app'],
			where: {
				name,
			},
		});
	}

	public async getJobByNameOrError(name: string): Promise<JobEntity> {
		const job = await this.getJobByName(name);

		if (!job) throw new BadRequestException(`Job "${name}" does not exist`);

		return job;
	}

	public async updateJob(job: Partial<JobEntity>): Promise<JobEntity> {
		const currentJob = await this.getJobByNameOrError(job.name!);

		const savedJob = await this.appRepository.save({
			id: currentJob.id,
			...job,
		});

		return {
			...savedJob,
			app: currentJob.app,
			enabled:
				savedJob.enabled === undefined
					? currentJob.enabled
					: savedJob.enabled,
		};
	}

	public async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		if (await this.appRepository.existsBy({ name: entity.name }))
			throw new BadRequestException(`Job "${entity.name}" already exist`);

		const result = await this.appRepository.save(entity);

		return this.getJobByNameOrError(result.name);
	}

	public async removeJobByName(name: string): Promise<UpdateResult> {
		return this.appRepository.softDelete({ name });
	}
}
