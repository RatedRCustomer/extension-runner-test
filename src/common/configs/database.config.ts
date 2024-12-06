import { DataSourceOptions } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { redisConfig } from './redis.config';

const env = process.env;

export const databaseConfig: DataSourceOptions = {
	type: 'postgres',
	host: env.DB_HOST,
	port: Number(env.DB_PORT),
	schema: env.DB_SCHEMA || 'public',
	username: env.DB_USER,
	password: env.DB_PASSWORD,
	database: env.DB_DATABASE,
	poolSize: Number(env.DB_MAX_POOL_SIZE || 10),
	parseInt8: true,
	cache: {
		type: 'ioredis',
		options: redisConfig,
	},
	namingStrategy: new SnakeNamingStrategy(),
	migrations: ['dist/common/modules/database/migrations/*.migration.js'],
	// logging: true,
};
