import { IsOptional, IsString } from 'class-validator';

export class RegisterAppDto {
	@IsString()
	name: string;

	@IsString()
	repositoryUrl: string;

	@IsString()
	@IsOptional()
	branch?: string;
}

export class ReloadAppDto {
	@IsString()
	@IsOptional()
	branch?: string;
}
