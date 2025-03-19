import { Worker } from 'worker_threads';
import { AppEntity, JobEntity } from '../database';
import {
	HttpException,
	InternalServerErrorException,
	Logger,
} from '@nestjs/common';
import { HookTypeEnum, MethodTypeEnum } from '@suppa/sdk';
import crypto from 'crypto';
import { IAccountPayload, QueryOptions } from '@suppa/proto-definitions';

export class Application {
	readonly worker: Worker;
	readonly workerThreadId: number;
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
		this.workerThreadId = worker.threadId;

		this.subscribeOnExit();
		this.subscribeMessage();
	}

	subscribeOnExit(): void {
		this.worker.once('exit', (code) => {
			Logger.warn(
				`Worker stop with code: ${code}`,
				`Worker "${this.workerThreadId}"`,
			);
		});
	}

	subscribeMessage(): void {
		this.worker.addListener('message', (message) => {
			if (!message?.requestId) return;

			const { requestId, response, error } = message;

			const request = this.rpsCallbacks.get(requestId);
			if (!request) return;

			if (error) {
				if (error.status)
					request.reject(
						new HttpException(error.response, error.status),
					);
				else
					request.reject(
						new InternalServerErrorException(error.message),
					);
			} else request.resolve(response);

			this.rpsCallbacks.delete(requestId);
		});
	}

	async scheduleJob(
		jobEntity: JobEntity,
		accountPayload: Pick<IAccountPayload, 'tenant'>,
	): Promise<void> {
		return this.request('schedule-job', {
			jobEntity,
			accountPayload,
		});
	}

	async updateJob(
		jobEntity: JobEntity,
		accountPayload: Pick<IAccountPayload, 'tenant'>,
	): Promise<void> {
		return this.request('update-job', {
			jobEntity,
			accountPayload,
		});
	}

	async cancelJob(jobId: number): Promise<void> {
		return this.request('cancel-job', {
			jobId,
		});
	}

	async callHook(
		hook: HookTypeEnum,
		table: string,
		inputData: any | any[],
		options: QueryOptions,
	): Promise<any | any[]> {
		return this.request('call-hook', {
			hook,
			table,
			options,
			inputData,
		});
	}

	async hasController(
		method: MethodTypeEnum,
		path: string,
	): Promise<boolean> {
		return this.request('has-controller', {
			method,
			path,
		});
	}

	callControllerMethod(
		method: MethodTypeEnum,
		path: string,
		request: any,
		options: QueryOptions,
	): Promise<boolean> {
		return this.request('custom-request', {
			method,
			path,
			request,
			options,
		});
	}

	async stop(): Promise<number> {
		return this.worker?.terminate();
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
