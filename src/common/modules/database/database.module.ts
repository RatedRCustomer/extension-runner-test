import { TypeOrmModule } from '@nestjs/typeorm';
import { Module, OnModuleDestroy } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { databaseConfig, redisConfig } from '../../configs';
import { entities } from './entities';
import { DataSource } from 'typeorm';
import {
	AppService,
	EnvService,
	JobService,
	RedisLockService,
	RedisService,
} from './services';
import { RedisModule } from '@nestjs-modules/ioredis';

@Module({
	imports: [
		TypeOrmModule.forRoot({
			...databaseConfig,
			autoLoadEntities: true,
			synchronize: true,
		}),
		TypeOrmModule.forFeature(entities),
		RedisModule.forRoot({
			type: 'single',
			options: redisConfig,
		}),
	],
	providers: [
		AppService,
		JobService,
		RedisLockService,
		RedisService,
		EnvService,
	],
	exports: [
		AppService,
		JobService,
		RedisLockService,
		RedisService,
		EnvService,
	],
})
export class DatabaseModule implements OnModuleDestroy {
	constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

	onModuleDestroy() {
		return this.dataSource.destroy();
	}
}
