import { TypeOrmModule } from '@nestjs/typeorm';
import { Module, OnModuleDestroy } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { databaseConfig } from '../../configs';
import { entities } from './entities';
import { DataSource } from 'typeorm';
import { AppService, EnvService, JobService } from './services';
import { CacheModule } from '../cache';

@Module({
	imports: [
		TypeOrmModule.forRoot({
			...databaseConfig,
			autoLoadEntities: true,
			synchronize: true,
		}),
		TypeOrmModule.forFeature(entities),
		CacheModule,
	],
	providers: [AppService, JobService, EnvService],
	exports: [AppService, JobService, EnvService],
})
export class DatabaseModule implements OnModuleDestroy {
	constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

	onModuleDestroy() {
		return this.dataSource.destroy();
	}
}
