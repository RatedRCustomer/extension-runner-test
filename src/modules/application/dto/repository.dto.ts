import { IsNumber, IsPositive, IsString, IsUrl } from 'class-validator';

export class RegisterAppDto {
	@IsString()
	name: string;

	@IsString()
	repositoryUrl: string;
}

export class ReloadAppDto {
	@IsString()
	name: string;
}
