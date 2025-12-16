import { Module } from '@nestjs/common';
import { RepositoryService } from './services';
import { CacheModule } from '../cache';

@Module({
	imports: [CacheModule],
	providers: [RepositoryService],
	exports: [RepositoryService],
})
export class GitModule {}
