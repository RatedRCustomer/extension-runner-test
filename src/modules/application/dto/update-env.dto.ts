import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateEnvDto {
	@IsString()
	@Length(1, 100)
	@IsOptional()
	key: string;

	@IsString()
	@IsOptional()
	value: string;
}
