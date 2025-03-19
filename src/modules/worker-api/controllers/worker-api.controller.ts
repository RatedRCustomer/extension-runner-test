import {
	JobEntity,
	MessageService,
	VirtualMachineService,
} from '../../../common';
import { MessagePattern } from '@nestjs/microservices';
import { Controller } from '@nestjs/common';

@Controller()
export class WorkerApiController {
	constructor(
		private readonly virtualMachineService: VirtualMachineService,
		private readonly messageService: MessageService,
	) {
		messageService.registerHandler('call-hook', this.callHook.bind(this));
		messageService.registerHandler(
			'schedule-job',
			this.scheduleJob.bind(this),
		);
		messageService.registerHandler('update-job', this.updateJob.bind(this));
		messageService.registerHandler(
			'has-controller',
			this.hasController.bind(this),
		);
		messageService.registerHandler(
			'custom-request',
			this.customRequest.bind(this),
		);
	}

	// @MessagePattern('call-hook')
	async scheduleJob(data: any): Promise<void> {
		const { jobEntity, accountPayload } = data;

		this.virtualMachineService.scheduleJob(jobEntity, accountPayload);
	}

	async cancelJob(jobId: number): Promise<void> {
		this.virtualMachineService.cancelJob(jobId);
	}

	async updateJob(data: any): Promise<void> {
		const { jobEntity, accountPayload } = data;

		if (jobEntity.enabled) {
			this.virtualMachineService.scheduleJob(jobEntity, accountPayload);
		} else {
			this.virtualMachineService.cancelJob(jobEntity.id);
		}
	}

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
