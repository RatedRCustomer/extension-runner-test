import { ApplicationModule } from '../../common';
import { Module } from '@nestjs/common';
import {
	AppJobController,
	AppHookController,
	AppRuntimeController,
} from './controllers';

@Module({
	imports: [ApplicationModule],
	controllers: [AppJobController, AppHookController, AppRuntimeController],
})
export class RabbitmqApiModule {}
