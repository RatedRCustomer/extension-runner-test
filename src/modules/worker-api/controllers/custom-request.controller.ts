import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { VirtualMachineService } from '../../../common';

@Controller()
export class CustomRequestController {
	constructor(
		private readonly virtualMachineService: VirtualMachineService,
	) {}

	@MessagePattern('has-controller')
	async hasController(data: any): Promise<any> {
		return this.virtualMachineService.hasController(data.method, data.path);
	}
}
