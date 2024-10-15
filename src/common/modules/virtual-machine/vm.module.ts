import { Module } from '@nestjs/common';
import { VirtualMachineService } from './services';

@Module({
	providers: [VirtualMachineService],
	exports: [VirtualMachineService],
})
export class VirtualMachineModule {}
