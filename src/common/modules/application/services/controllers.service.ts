import { Injectable, NotFoundException } from '@nestjs/common';
import { QueryOptions } from '@suppa/proto-definitions';
import { MethodTypeEnum, QueryManager } from '@suppa/sdk';
import { ApplicationService } from './application.service';
import { Application } from '../application';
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
