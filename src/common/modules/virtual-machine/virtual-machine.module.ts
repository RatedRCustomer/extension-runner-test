import { Module } from '@nestjs/common';
import {
	BuilderService,
	MessageService,
	VirtualMachineService,
} from './services';

@Module({
	providers: [VirtualMachineService, BuilderService, MessageService],
	exports: [VirtualMachineService, MessageService],
})
export class VirtualMachineModule {}
