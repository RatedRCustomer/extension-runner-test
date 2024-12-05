import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JobEntity } from '../entities';
import { DeepPartial, Repository, UpdateResult } from 'typeorm';

@Injectable()
export class JobService {
	constructor(
		@InjectRepository(JobEntity)
		private readonly appRepository: Repository<JobEntity>,
	) {}

	public async getNotDeletedJobs(): Promise<JobEntity[]> {
		return this.appRepository.find({
			where: {
				deletedAt: undefined,
			},
		});
	}

	public async getAllActiveJobs(): Promise<JobEntity[]> {
		return this.appRepository.find({
			relations: ['app'],
			where: {
				enabled: true,
				deletedAt: undefined,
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

	public async updateJob(job: Partial<JobEntity>): Promise<JobEntity> {
		const currentJob = await this.getJobByName(job.name!);

		if (!currentJob)
			throw new BadRequestException(`Job "${job.name}" does not exist`);

		return this.appRepository
			.save({
				id: currentJob.id,
				...job,
			})
			.then((data) => ({
				...data,
				app: currentJob.app,
				enabled:
					data.enabled === undefined
						? currentJob.enabled
						: data.enabled,
			}));
	}

	public async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		if (await this.appRepository.existsBy({ name: entity.name }))
			throw new BadRequestException(`Job "${entity.name}" already exist`);

		const result = await this.appRepository.save(entity);

		return this.getJobByName(result.name) as Promise<JobEntity>;
	}

	public async removeJobByName(name: string): Promise<UpdateResult> {
		return this.appRepository.softDelete({ name });
	}
}
