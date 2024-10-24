import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

@Entity('apps')
export class AppEntity {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ unique: true })
	name: string;

	@Column()
	repositoryURL: string;

	@Column()
	tenantId: number;
}
