import { InjectRepository } from '@nestjs/typeorm';
import { Injectable, NotFoundException } from '@nestjs/common';
import { AppEntity } from '../entities';
import { Repository } from 'typeorm';

@Injectable()
export class AppService {
	constructor(
		@InjectRepository(AppEntity)
		private readonly appRepository: Repository<AppEntity>,
	) {}

	async getAllApps(): Promise<AppEntity[]> {
		return this.appRepository.find();
	}

	async *getAppsGen(step: number = 10): AsyncGenerator<AppEntity[]> {
		const count = await this.appRepository.count();
		let skip = 0;

		while (skip < count) {
			yield this.appRepository.find({ skip, take: step });
			skip += step;
		}
	}

	async getAppsByTenantId(tenantId: number): Promise<AppEntity[]> {
		return this.appRepository.find({
			where: { tenantId },
		});
	}

	async getAppByName(name: string): Promise<AppEntity | null> {
		return this.appRepository.findOneBy({ name });
	}

	async getAppByNameOrError(name: string): Promise<AppEntity> {
		const entity = await this.getAppByName(name);

		if (!entity) throw new NotFoundException(`App "${name}" not found`);

		return entity;
	}
}
