import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

@Entity('apps')
export class AppEntity {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ unique: true })
	name: string;

	@Column()
	repositoryUrl: string;

	@Column()
	tenantId: number;
}
