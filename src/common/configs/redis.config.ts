import { RedisClientOptions } from 'redis';
import { RedisOptions } from 'ioredis';

const env = process.env;

const REDIS_PORT = env.REDIS_PORT ? Number(env.REDIS_PORT) : undefined;

export const redisConfig: RedisClientOptions = {
	username: env.REDIS_USER || undefined,
	password: env.REDIS_PASSWORD || undefined,
	database: Number(env.REDIS_DATABASE),
	socket: {
		port: REDIS_PORT,
		host: env.REDIS_HOST,
		reconnectStrategy: Number(env.REDIS_RECONNECT_COUNT),
	},
};

export const ioRedisConfig: RedisOptions = {
	host: env.REDIS_HOST,
	port: REDIS_PORT,
	username: env.REDIS_USER,
	password: env.REDIS_PASSWORD,
	db: Number(env.REDIS_DATABASE),
	maxLoadingRetryTime: Number(env.REDIS_RECONNECT_COUNT),
};
