import {
	Body,
	Controller,
	Delete,
	Get,
	Inject,
	OnModuleInit,
	Param,
	Post,
} from '@nestjs/common';

const SERVICE = 'JobService';

@Controller('job')
export class JobController {
	// private jobService: IJobService;
	//
	// constructor(
	// 	@Inject('EXTENSION_RUNNER_PACKAGE') private readonly client: ClientGrpc,
	// ) {}
	//
	// onModuleInit(): void {
	// 	this.jobService = this.client.getService<IJobService>(SERVICE);
	// }
	//
	// @Get('')
	// async getJobs(): Promise<IJob[]> {
	// 	const result = this.jobService.getJobs(new Empty());
	// 	return firstValueFrom(result).then((data) => data.jobs);
	// }
	//
	// @Post('force-execute/:name')
	// async forceExecuteJob(@Param('name') name: string): Promise<void> {
	// 	const result = this.jobService.forceExecuteJob({ name });
	// 	await firstValueFrom(result);
	// }
	//
	// @Post('register')
	// async registerJob(@Body() body: RegisterJobDto): Promise<IRegisterJobRes> {
	// 	const result = this.jobService.registerJob(body);
	// 	return firstValueFrom(result);
	// }
	//
	// @Post('update/:name')
	// async updateJob(
	// 	@Param('name') name: string,
	// 	@Body() body: UpdateJobDto,
	// ): Promise<IUpdateJobRes> {
	// 	const result = this.jobService.updateJob({
	// 		...body,
	// 		name,
	// 	});
	// 	return firstValueFrom(result);
	// }
	//
	// @Delete('remove/:name')
	// async removeJob(@Param('name') name: string): Promise<void> {
	// 	const result = this.jobService.removeJob({ name });
	// 	await firstValueFrom(result);
	// }
}
