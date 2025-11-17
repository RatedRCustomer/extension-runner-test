import { IsInt, IsPositive, IsString } from 'class-validator';

export class StopJobDto {
	@IsString()
	schema: string;

	@IsInt()
	@IsPositive()
	jobId: number;
}
