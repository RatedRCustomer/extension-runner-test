import { Module } from '@nestjs/common';
import { QueryHookModule } from '../modules';
import { DatabaseModule } from '../common';

@Module({
	imports: [QueryHookModule, DatabaseModule],
})
export class AppModule {}
