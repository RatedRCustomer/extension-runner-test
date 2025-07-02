import { MessageService, VirtualMachineService } from '../../../common';
// import { MessagePattern } from '@nestjs/microservices';
import { Controller } from '@nestjs/common';

@Controller()
export class CustomRequestController {
	constructor(
		private readonly virtualMachineService: VirtualMachineService,
		private readonly messageService: MessageService,
	) {
		messageService.registerHandler('call-hook', this.callHook.bind(this));
		messageService.registerHandler('call-job', this.callJob.bind(this));
		messageService.registerHandler(
			'has-controller',
			this.hasController.bind(this),
		);
		messageService.registerHandler(
			'custom-request',
			this.customRequest.bind(this),
		);
	}

	// @MessagePattern('call-job')
	async callJob(data: any): Promise<any | any[]> {
		const { jobName, options } = data;

		return this.virtualMachineService.callJob(jobName, options);
	}

	// @MessagePattern('call-hook')
	async callHook(data: any): Promise<any | any[]> {
		const { hook, table, options, inputData } = data;

		return this.virtualMachineService.callHook(
			hook,
			table,
			inputData,
			options,
		);
	}

	// @MessagePattern('has-controller')
	async hasController(data: any): Promise<any> {
		const { method, path } = data;

		return this.virtualMachineService.hasController(method, path);
	}

	// @MessagePattern('custom-request')
	async customRequest(data: any): Promise<any> {
		const { method, path, request, options } = data;

		return this.virtualMachineService.callControllerMethod(
			method,
			path,
			request,
			options,
		);
	}
}
