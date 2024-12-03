import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JobEntity } from '../entities';
import { DeepPartial, Repository } from 'typeorm';

@Injectable()
export class JobService {
	constructor(
		@InjectRepository(JobEntity)
		private readonly appRepository: Repository<JobEntity>,
	) {}

	public async getAllActiveJobs(): Promise<JobEntity[]> {
		return this.appRepository.find({
			relations: ['app'],
			where: {
				enabled: true,
			},
		});
	}

	public async getJob(jobName: string): Promise<JobEntity | null> {
		return this.appRepository.findOne({
			relations: ['app'],
			where: {
				name: jobName,
			},
		});
	}

	public async updateJob(job: Partial<JobEntity>): Promise<JobEntity> {
		const currentJob = await this.getJob(job.name!);
		return this.appRepository.save({
			id: currentJob?.id,
			...job,
		});
	}

	public async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		if (await this.appRepository.existsBy({ name: entity.name }))
			throw new BadRequestException(`Job "${entity.name}" already exist`);

		const result = await this.appRepository.save(entity);

		return this.getJob(result.name) as Promise<JobEntity>;
	}
}
