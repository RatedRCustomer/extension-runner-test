import { Module } from '@nestjs/common';
import { BuilderService, VirtualMachineService } from './services';

@Module({
	providers: [VirtualMachineService, BuilderService],
	exports: [VirtualMachineService],
})
export class VirtualMachineModule {}
