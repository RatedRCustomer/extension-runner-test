import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class RegisterJobDto {
	@IsString()
	name: string;

	@IsString()
	interval: string;

	@IsNumber()
	appId: number;

	@IsBoolean()
	enabled: boolean;
}

export class UpdateJobDto {
	@IsOptional()
	@IsString()
	name?: string;

	@IsOptional()
	@IsString()
	interval?: string;

	@IsOptional()
	@IsBoolean()
	enabled?: boolean;
}
