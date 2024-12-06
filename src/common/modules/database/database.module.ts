import { TypeOrmModule } from '@nestjs/typeorm';
import { Module, OnModuleDestroy } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { databaseConfig, ioRedisConfig } from '../../configs';
import { entities } from './entities';
import { DataSource } from 'typeorm';
import {
	AppService,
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
			options: ioRedisConfig,
		}),
	],
	providers: [AppService, JobService, RedisLockService, RedisService],
	exports: [AppService, JobService, RedisLockService, RedisService],
})
export class DatabaseModule implements OnModuleDestroy {
	constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

	onModuleDestroy() {
		return this.dataSource.destroy();
	}
}
