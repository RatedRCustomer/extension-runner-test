import { Module } from '@nestjs/common';
import { MessageService, VirtualMachineService } from './services';
import { RabbitMqModule } from '../rabbitmq';

@Module({
	imports: [RabbitMqModule],
	providers: [VirtualMachineService, MessageService],
	exports: [VirtualMachineService, MessageService],
})
export class VirtualMachineModule {}
