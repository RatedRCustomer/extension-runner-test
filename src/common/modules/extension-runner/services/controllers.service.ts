import { Injectable, NotFoundException } from '@nestjs/common';
import { QueryOptions } from '@suppa/proto-definitions';
import { MethodTypeEnum } from '@suppa/sdk';
import { Manager } from '@suppa/sdk';
import { AppRunnerService } from './app-runner.service';

@Injectable()
export class ControllersService {
	constructor(private readonly appRunnerService: AppRunnerService) {}

	async runControllerMethod(
		method: MethodTypeEnum,
		path: string,
		data: any,
		options: QueryOptions,
	): Promise<any> {
		const { tokenPayload, schema, traceId } = options;

		const apps = this.appRunnerService.getVMByTenantId(
			tokenPayload.tenant.id,
		);
		const manager = new Manager(this.appRunnerService.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
			traceId,
		});

		const app = apps.find((app) => app.hasController(path));

		if (!app) throw new NotFoundException();

		const hook = app.getControllerHook(method, path);

		return hook(data, manager, {
			id: tokenPayload.accountId,
			username: tokenPayload.username,
		});
	}

	private extractArguments(req: any, metadata: Record<number, any>): any[] {
		const args: any[] = [];

		for (const [index, meta] of Object.entries(metadata) as [
			string,
			{ type: string; data: string },
		][]) {
			const { type, data } = meta;
			const i = parseInt(index);

			switch (type) {
				case 'body':
					args[i] = data ? req.body[data] : req.body;
					break;
				case 'headers':
					args[i] = data
						? req.headers[data.toLowerCase()]
						: req.headers;
					break;
				case 'param':
					args[i] = data ? req.params[data] : req.params;
					break;
				case 'query':
					args[i] = data ? req.query[data] : req.query;
					break;
				case 'custom':
					args[i] = req.customData ? req.customData[data] : undefined;
					break;
				case 'session':
					args[i] = data ? req.session[data] : req.session;
					break;
				case 'request':
					args[i] = req;
					break;
				case 'account':
					args[i] = req.account;
					break;
				case 'manager':
					args[i] = req.manager;
					break;
				default:
					args[i] = undefined;
			}
		}

		return args;
	}
}
