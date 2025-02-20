import { WorkerApiModule } from '../../modules';
import { Module } from '@nestjs/common';

@Module({
	imports: [WorkerApiModule],
})
export class AppModule {}
