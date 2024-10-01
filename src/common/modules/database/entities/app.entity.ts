import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('apps')
export class AppEntity {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ unique: true })
	name: string;

	@Column({ unique: true })
	tenantSchema: string;
}
