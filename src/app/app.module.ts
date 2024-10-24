import { Module } from '@nestjs/common';
import { RpcModule } from '../modules';
import { DatabaseModule } from '../common';

@Module({
	imports: [RpcModule, DatabaseModule],
})
export class AppModule {}
