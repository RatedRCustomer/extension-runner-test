import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository, UpdateResult } from 'typeorm';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EnvEntity } from '../entities';

@Injectable()
export class EnvService {
	constructor(
		@InjectRepository(EnvEntity)
		private readonly envRepository: Repository<EnvEntity>,
	) {}

	async getEnvsByAppId(
		appId: number,
	): Promise<Pick<EnvEntity, 'id' | 'key' | 'value'>[]> {
		return this.envRepository.find({
			select: {
				id: true,
				key: true,
				value: true,
			},
			where: { app: { id: appId } },
			cache: 5_000,
		});
	}

	async getEnvById(id: number): Promise<boolean> {
		return this.envRepository.existsBy({
			id,
		});
	}

	async getEnvByIdOrError(id: number): Promise<boolean | never> {
		if (!(await this.getEnvById(id)))
			throw new NotFoundException(
				`Environment with id "${id}" does not exist`,
			);

		return true;
	}

	async create(data: DeepPartial<EnvEntity>) {
		return this.envRepository.save({
			key: data.key,
			value: data.value,
			app: { id: data.app?.id },
		});
	}

	async updateById(
		id: number,
		data: Pick<EnvEntity, 'key' | 'value'>,
	): Promise<EnvEntity | undefined> {
		await this.getEnvByIdOrError(id);

		return this.envRepository.save({
			id,
			key: data.key || undefined,
			value: data.value,
		});
	}

	async removeById(id: number): Promise<UpdateResult> {
		return this.envRepository.softDelete({ id });
	}
}
