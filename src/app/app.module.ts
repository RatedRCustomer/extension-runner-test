import { Module } from '@nestjs/common';
import { QueryHookModule } from '../modules';

@Module({
	imports: [QueryHookModule],
})
export class AppModule {}
