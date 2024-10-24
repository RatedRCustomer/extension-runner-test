import { Injectable, OnModuleInit } from '@nestjs/common';
import { Extension } from '@suppa/sdk';

@Injectable()
export class VirtualMachineService implements OnModuleInit {
	onModuleInit() {
		throw new Error('Method not implemented.');
	}
}
