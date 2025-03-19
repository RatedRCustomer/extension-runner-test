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

@Entity('envs')
@Index(['key', 'value', 'app'], {
	unique: true,
	where: 'deleted_at IS NULL',
})
export class EnvEntity {
	@PrimaryGeneratedColumn()
	id: number;

	@Column()
	key: string;

	@Column({ nullable: true })
	value?: string;

	@ManyToOne(() => AppEntity, (app) => app.envs)
	app: AppEntity;

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;

	@DeleteDateColumn()
	deletedAt?: Date;
}
