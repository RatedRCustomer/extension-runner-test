export interface UserEntity {
	id: number;
	first_name: string;
	last_name: string;
	boss?: UserEntity;
	created_at: string;
	updated_at: string;
	deleted_at?: string;
}
