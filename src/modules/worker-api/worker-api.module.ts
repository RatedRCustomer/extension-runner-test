import { Module } from '@nestjs/common';
import { CustomRequestController } from './controllers';
import { VirtualMachineModule, MigrationsModule } from '../../common';

@Module({
	imports: [VirtualMachineModule, MigrationsModule],
	controllers: [CustomRequestController],
})
export class WorkerApiModule {}
