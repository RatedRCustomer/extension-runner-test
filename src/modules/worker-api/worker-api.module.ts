import { Module } from '@nestjs/common';
import { CustomRequestController } from './controllers';
import { VirtualMachineModule } from '../../common';

@Module({
	imports: [VirtualMachineModule],
	controllers: [CustomRequestController],
})
export class WorkerApiModule {}
