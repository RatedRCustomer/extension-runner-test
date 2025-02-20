import { Injectable, NotFoundException } from '@nestjs/common';
import { QueryOptions } from '@suppa/proto-definitions';
import { MethodTypeEnum, QueryManager } from '@suppa/sdk';
import { ApplicationService } from './application.service';
import { Application } from '../application';

@Injectable()
export class ControllersService {
	constructor(private readonly applicationService: ApplicationService) {}

	async runControllerMethod(
		method: MethodTypeEnum,
		path: string,
		request: any,
		options: QueryOptions,
	): Promise<any> {
		const { tokenPayload, schema, traceId } = options;

		const applications = this.applicationService.getApplicationsByTenantId(
			tokenPayload.tenant.id,
		);

		let application: Application | undefined;
		for (const app of applications) {
			const hasController = await app.hasController(method, path);

			if (hasController) {
				application = app;
				break;
			}
		}

		if (!application)
			throw new NotFoundException(
				`Method ${method}: "${path}" is not implemented`,
			);

		// const hook = app.getControllerHook(method, path);
		//
		// request.manager = new QueryManager(this.applicationService.grpcClient, {
		// 	tokenPayload: JSON.stringify(tokenPayload),
		// 	schema,
		// 	traceId,
		// });
		// request.account = {
		// 	id: tokenPayload.accountId,
		// 	username: tokenPayload.username,
		// };
		//
		// return hook(request);
	}
}
