import { Injectable, OnModuleInit } from '@nestjs/common';
import { Isolate, IsolateOptions, Reference } from 'isolated-vm';

@Injectable()
export class VirtualMachineService implements OnModuleInit {
	constructor() {}

	async createIsolate(
		code: string,
		options?: IsolateOptions,
	): Promise<Reference> {
		const isolate = new Isolate(options);
		const context = await isolate.createContext();
		const jail = context.global;

		jail.setSync('global', jail.derefInto());

		const script = await isolate.compileScript(code);
		await script.run(context);

		return jail;
	}

	onModuleInit() {
		throw new Error('Method not implemented.');
	}
}
