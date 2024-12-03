import {
	Column,
	CreateDateColumn,
	DeleteDateColumn,
	Entity,
	Index,
	ManyToOne,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from 'typeorm';
import { AppEntity } from './app.entity';

@Entity('jobs')
@Index(['name'], { unique: true, where: '"deleted_at" IS NULL' })
export class JobEntity {
	@PrimaryGeneratedColumn()
	id: number;

	@Column()
	name: string;

	@Column()
	interval: string;

	@ManyToOne(() => AppEntity, (app) => app.id)
	appId: number;

	@Column()
	enabled: boolean;

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;

	@DeleteDateColumn()
	deletedAt?: Date;
}
