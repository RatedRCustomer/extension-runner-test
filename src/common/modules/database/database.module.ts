import { TypeOrmModule } from '@nestjs/typeorm';
import { Module, OnModuleDestroy } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { databaseConfig } from '../../configs';
import { entities } from './entities';
import { DataSource } from 'typeorm';
import { AppService, JobService } from './services';

@Module({
	imports: [
		TypeOrmModule.forRoot({
			...databaseConfig,
			autoLoadEntities: true,
			synchronize: true,
		}),
		TypeOrmModule.forFeature(entities),
	],
	providers: [AppService, JobService],
	exports: [AppService, JobService],
})
export class DatabaseModule implements OnModuleDestroy {
	constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

	onModuleDestroy() {
		return this.dataSource.destroy();
	}
}
