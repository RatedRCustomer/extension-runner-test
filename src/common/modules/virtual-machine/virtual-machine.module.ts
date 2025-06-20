import { Module } from '@nestjs/common';
import {
	BuilderService,
	MessageService,
	VirtualMachineService,
} from './services';
import { RabbitMqModule } from '../rabbitmq';

@Module({
	imports: [RabbitMqModule],
	providers: [VirtualMachineService, BuilderService, MessageService],
	exports: [VirtualMachineService, MessageService],
})
export class VirtualMachineModule {}
