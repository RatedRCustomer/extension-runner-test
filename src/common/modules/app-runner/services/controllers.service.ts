import { Injectable, NotFoundException } from '@nestjs/common';
import { QueryOptions } from '@suppa/proto-definitions';
import { MethodTypeEnum, QueryManager } from '@suppa/sdk';
import { Manager } from '@suppa/sdk';
import { AppRunnerService } from './app-runner.service';

@Injectable()
export class ControllersService {
	constructor(private readonly appRunnerService: AppRunnerService) {}

	async runControllerMethod(
		method: MethodTypeEnum,
		path: string,
		request: any,
		options: QueryOptions,
	): Promise<any> {
		const { tokenPayload, schema, traceId } = options;

		const apps = this.appRunnerService.getVMByTenantId(
			tokenPayload.tenant.id,
		);

		const app = apps.find((app) => app.hasController(path));

		if (!app)
			throw new NotFoundException(
				`Method ${method}: "${path}" is not implemented`,
			);

		const hook = app.getControllerHook(method, path);

		request.manager = new QueryManager(this.appRunnerService.grpcClient, {
			tokenPayload: JSON.stringify(tokenPayload),
			schema,
			traceId,
		});
		request.account = {
			id: tokenPayload.accountId,
			username: tokenPayload.username,
			schema: tokenPayload.tenant.schema,
		};

		return hook(request);
	}
}
