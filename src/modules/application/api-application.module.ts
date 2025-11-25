import { Module } from '@nestjs/common';
import { CustomRequestController } from './controllers';
import { ApplicationModule } from '../../common';

@Module({
	imports: [ApplicationModule],
	controllers: [CustomRequestController],
})
export class ApiApplicationModule {}
