import { Injectable, NotFoundException } from '@nestjs/common';
import { MethodTypeEnum, QueryManager, QueryOptions } from '@suppa/sdk';
import { ApplicationService } from './application.service';
import { App } from '../app';
import { FastifyRequest } from 'fastify';

@Injectable()
export class ControllersService {
	constructor(private readonly applicationService: ApplicationService) {}

	async runControllerMethod(
		method: MethodTypeEnum,
		path: string,
		request: FastifyRequest,
		options: QueryOptions,
	): Promise<any> {
		const { tokenPayload } = options;
		const schema = tokenPayload.tenant.schema;

		const applications =
			this.applicationService.getApplicationsBySchema(schema);

		let application: App | undefined;
		for (const app of applications) {
			const hasController = await app.hasController(method, path);

			if (hasController) {
				application = app;
				break;
			}
		}
		application = applications[0];
		if (!application)
			throw new NotFoundException(
				`Method ${method}: "${path}" is not implemented`,
			);

		const { id, url, query, headers, body, params } = request;

		return application.callControllerMethod(
			method,
			path,
			{ id, method, url, query, headers, body, params },
			options,
		);
	}
}
