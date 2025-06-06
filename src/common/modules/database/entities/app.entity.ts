import {
	Column,
	CreateDateColumn,
	DeleteDateColumn,
	Entity,
	OneToMany,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from 'typeorm';
import { JobEntity } from './job.entity';
import { EnvEntity } from './env.entity';

@Entity('apps')
export class AppEntity {
	@PrimaryGeneratedColumn()
	id: number;

	@Column()
	name: string;

	@Column()
	repositoryUrl: string;

	@Column({ nullable: true })
	branch?: string;

	@Column()
	tenantId: number;

	@Column()
	schema: string;

	@OneToMany(() => JobEntity, (entity) => entity.app)
	jobs: JobEntity[];

	@OneToMany(() => EnvEntity, (entity) => entity.app)
	envs: EnvEntity[];

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;

	@DeleteDateColumn()
	deletedAt?: Date;
}
