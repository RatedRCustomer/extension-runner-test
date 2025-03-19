import { Module } from '@nestjs/common';
import { WorkerApiController } from './controllers';
import { VirtualMachineModule } from '../../common';

@Module({
	imports: [VirtualMachineModule],
	controllers: [WorkerApiController],
})
export class WorkerApiModule {}
