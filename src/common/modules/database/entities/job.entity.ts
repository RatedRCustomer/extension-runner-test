import {
	Column,
	CreateDateColumn,
	DeleteDateColumn,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from 'typeorm';
import { AppEntity } from './app.entity';

@Entity('jobs')
export class JobEntity {
	@PrimaryGeneratedColumn()
	id: number;

	@Column()
	name: string;

	@Column()
	interval: string;

	@ManyToOne(
		() => AppEntity,
		(app) => ({
			name: app.name,
			schema: app.schema,
			tenantId: app.tenantId,
		}),
	)
	@JoinColumn({ name: 'app_id' })
	app: AppEntity;

	@Column()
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
