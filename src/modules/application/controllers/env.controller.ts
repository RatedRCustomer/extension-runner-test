import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Post,
	Put,
	Request,
} from '@nestjs/common';
import { EnvService } from '../../../common';
import { CreateEnvDto, UpdateEnvDto } from '../dto';
import { FastifyRequest } from 'fastify';

@Controller('')
export class EnvController {
	constructor(private readonly envService: EnvService) {}

	@Get(':appId/env')
	async getEnv(
		@Param('appId') appId: number,
		@Request() request: FastifyRequest,
	) {
		return this.envService.getEnvsByAppId(appId);
	}

	@Put(':appId/env')
	async createEnv(
		@Param('appId') appId: number,
		@Body() body: CreateEnvDto,
		@Request() request: FastifyRequest,
	) {
		return this.envService.create({
			key: body.key,
			value: body.value,
			app: {
				id: appId,
			},
		});
	}

	@Post('/env/:id')
	async updateEnv(
		@Param('id') id: string,
		@Body() body: UpdateEnvDto,
		@Request() request: FastifyRequest,
	) {
		return this.envService.updateById(parseInt(id), {
			key: body.key,
			value: body.value,
		});
	}

	@Delete('/env/:id')
	async removeEnv(
		@Param('id') id: number,
		@Request() request: FastifyRequest,
	) {
		await this.envService.removeById(id);
	}
}
