import { RedisOptions } from 'ioredis';

const env = process.env;

export const redisConfig: RedisOptions = {
	host: env.REDIS_HOST,
	port: env.REDIS_PORT ? Number(env.REDIS_PORT) : undefined,
	username: env.REDIS_USER,
	password: env.REDIS_PASSWORD,
	db: Number(env.REDIS_DATABASE),
	maxLoadingRetryTime: Number(env.REDIS_RECONNECT_COUNT),
};
