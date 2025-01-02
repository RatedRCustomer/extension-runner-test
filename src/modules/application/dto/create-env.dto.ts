import { IsString, Length } from 'class-validator';

export class CreateEnvDto {
	@IsString()
	@Length(1, 100)
	key: string;

	@IsString()
	value: string;
}
