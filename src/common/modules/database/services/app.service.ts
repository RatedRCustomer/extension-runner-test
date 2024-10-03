import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AppEntity } from '../entities';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class AppService {
	constructor(
		@InjectRepository(AppEntity)
		private readonly appRepository: Repository<AppEntity>,
	) {}

	getApps(): Promise<AppEntity[]> {
		return this.appRepository.find();
	}
}
