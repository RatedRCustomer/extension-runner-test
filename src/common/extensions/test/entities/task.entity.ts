import { UserEntity } from './user.entity';
import { EnumEntity } from './enum.entity';

export interface TaskEntity {
	id: number;
	title: string;
	description: string;
	status: EnumEntity;
	owner: UserEntity;
	watchers: UserEntity[];
	created_at: string;
	updated_at: string;
	deleted_at?: string;
}
