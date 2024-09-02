import { Module } from '@nestjs/common';
import { DatabaseModule } from '../common';
import { AuthModule } from '../modules';

@Module({
	imports: [DatabaseModule, AuthModule],
})
export class AppModule {}
