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

	async createJob(entity: DeepPartial<JobEntity>): Promise<JobEntity> {
		if (await this.appRepository.existsBy({ name: entity.name }))
			throw new BadRequestException(`Job "${entity.name}" already exist`);

		return this.appRepository.save(entity);
	}
}
