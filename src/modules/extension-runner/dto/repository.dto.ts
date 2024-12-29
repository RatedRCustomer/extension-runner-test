import { IsNumber, IsPositive, IsString, IsUrl } from 'class-validator';

export class RegisterAppDto {
	@IsString()
	name: string;

	@IsUrl()
	repositoryUrl: string;

	@IsNumber()
	@IsPositive()
	tenantId: number;
}

export class ReloadAppDto {
	@IsString()
	name: string;
}
