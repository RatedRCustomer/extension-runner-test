import { Module } from '@nestjs/common';
import { RepositoryService } from './services';

@Module({
	imports: [],
	providers: [RepositoryService],
	exports: [RepositoryService],
})
export class GitModule {}
