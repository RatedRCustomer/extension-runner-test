import {
	Injectable,
	InternalServerErrorException,
	OnModuleInit,
} from '@nestjs/common';
import { BuilderService } from './builder.service';
import { parentPort, workerData } from 'worker_threads';
import { AppEntity } from '../../database';
import { VirtualMachine } from '../vm';
import { MethodTypeEnum } from '@suppa/sdk';

@Injectable()
export class VirtualMachineService implements OnModuleInit {
	private virtualMachine: VirtualMachine;

	constructor(private readonly builderService: BuilderService) {}

	async onModuleInit() {
		const { env: systemEnv, appEntity } = workerData;
		const currentDir = systemEnv.cwd as string;

		const bundle = await this.builderService.build(currentDir);
		const env = this.getAppEnvs(appEntity);

		this.virtualMachine = await this.createVirtualMachine(bundle.path, env);
	}

	async hasController(
		method: MethodTypeEnum,
		path: string,
	): Promise<boolean> {
		return this.virtualMachine.hasController(method, path);
	}

	private async createVirtualMachine(
		indexPath: string,
		env?: Record<string, any>,
	): Promise<VirtualMachine> {
		return VirtualMachine.create(indexPath, env);
	}

	private getAppEnvs(appEntity: AppEntity): Record<string, unknown> {
		return (appEntity as AppEntity).envs?.reduce(
			(obj: Record<string, unknown>, item) => {
				obj[item.key] = item.value;

				return obj;
			},
			{},
		);
	}
}
