import { InjectRepository } from '@nestjs/typeorm';
import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { AppEntity } from '../entities';
import { DeepPartial, Repository, UpdateResult } from 'typeorm';

@Injectable()
export class AppService {
	constructor(
		@InjectRepository(AppEntity)
		private readonly appRepository: Repository<AppEntity>,
	) {}

	async *getAppsGen(step: number = 10): AsyncGenerator<AppEntity[]> {
		const count = await this.appRepository.count();
		let skip = 0;

		while (skip < count) {
			yield this.appRepository.find({
				relations: ['envs'],
				select: {
					id: true,
					name: true,
					branch: true,
					schema: true,
					repositoryUrl: true,
					tenantId: true,
					envs: {
						id: true,
						key: true,
						value: true,
					},
				},
				skip,
				take: step,
			});
			skip += step;
		}
	}

	async getAppByName(name: string): Promise<AppEntity | null> {
		return this.appRepository.findOne({
			relations: ['envs'],
			select: {
				id: true,
				name: true,
				repositoryUrl: true,
				branch: true,
				tenantId: true,
				envs: {
					id: true,
					key: true,
					value: true,
				},
			},
			where: { name },
		});
	}

	async getAppByNameOrError(name: string): Promise<AppEntity> {
		const entity = await this.getAppByName(name);

		if (!entity) throw new NotFoundException(`App "${name}" not found`);

		return entity;
	}

	async createApp(entity: DeepPartial<AppEntity>): Promise<AppEntity> {
		if (await this.appRepository.existsBy({ name: entity.name }))
			throw new BadRequestException(`App "${entity.name}" already exist`);

		return this.appRepository.save(entity);
	}

	async updateAppBranch(name: string, branch: string): Promise<UpdateResult> {
		return this.appRepository.update({ name }, { branch });
	}

	async removeAppByName(name: string): Promise<UpdateResult> {
		return this.appRepository.softDelete({ name });
	}
}
