import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { RegisterJobDto, UpdateJobDto } from '../dto';
import { JobRunnerService } from '../../../common';
import { JobObject } from '../types';

@Controller('jobs')
export class JobController {
	constructor(private readonly jobRunnerService: JobRunnerService) {}

	@Get('')
	async getJobs(): Promise<JobObject[]> {
		const result = await this.jobRunnerService.getJobs();

		return result.map(
			({ name, app, id, interval, enabled, lastStart }) => ({
				id,
				name,
				interval,
				appId: app.id,
				enabled: enabled,
				lastStart: lastStart,
			}),
		);
	}

	@Post('force-execute/:id')
	async forceExecuteJob(@Param('id') id: string): Promise<void> {
		await this.jobRunnerService.forceExecuteJob(parseInt(id));
	}

	@Post('register')
	async registerJob(@Body() body: RegisterJobDto): Promise<{ id: number }> {
		const { name, interval, enabled, appId } = body;

		return this.jobRunnerService.createJob({
			name,
			interval,
			app: {
				id: appId,
			},
			enabled,
		});
	}

	@Post('update/:id')
	async updateJob(
		@Param('id') id: string,
		@Body() body: UpdateJobDto,
	): Promise<{ id: number }> {
		const { name, interval, enabled } = body;

		return this.jobRunnerService.updateJob({
			id: parseInt(id),
			name,
			interval,
			enabled,
		});
	}

	@Delete('remove/:id')
	async removeJob(@Param('id') id: string): Promise<void> {
		await this.jobRunnerService.removeJobById(parseInt(id));
	}
}
