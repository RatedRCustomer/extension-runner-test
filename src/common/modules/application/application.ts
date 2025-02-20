import { Worker } from 'worker_threads';
import { AppEntity } from '../database';
import { InternalServerErrorException } from '@nestjs/common';
import { MethodTypeEnum } from '@suppa/sdk';
import crypto from 'crypto';

export class Application {
	readonly worker: Worker;
	readonly appEntity: AppEntity;

	private rpsCallbacks: Map<
		string,
		{
			resolve: (value: any) => void;
			reject: (reason?: any) => void;
		}
	>;

	constructor(worker: Worker, appEntity: AppEntity) {
		this.rpsCallbacks = new Map();
		this.appEntity = appEntity;
		this.worker = worker;

		worker.addListener('message', (message) => {
			if (!message?.requestId) return;

			const { requestId, response, error } = message;

			const request = this.rpsCallbacks.get(requestId);
			if (!request) return;

			if (error) request.reject(new InternalServerErrorException(error));
			else request.resolve(response);

			this.rpsCallbacks.delete(requestId);
		});
	}

	hasController(method: MethodTypeEnum, path: string): Promise<boolean> {
		return this.request('has-controller', {
			method,
			path,
		});
	}

	private request(pattern: string, data: any): Promise<any> {
		const requestId = crypto.randomUUID();

		return new Promise((resolve, reject) => {
			this.rpsCallbacks.set(requestId, {
				resolve,
				reject,
			});

			this.worker.postMessage({ requestId, pattern, data });
		});
	}
}
