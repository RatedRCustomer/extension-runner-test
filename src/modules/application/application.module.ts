import { Module } from '@nestjs/common';
import { EnvController } from './controllers';
import { DatabaseModule } from '../../common';

@Module({
	imports: [DatabaseModule],
	controllers: [EnvController],
})
export class ApplicationModule {}
