import { RedisClientOptions } from 'redis';

const env = process.env;

export const redisConfig: RedisClientOptions = {
	username: env.REDIS_USER || undefined,
	password: env.REDIS_PASSWORD || undefined,
	database: Number(env.REDIS_DATABASE),
	socket: {
		port: env.REDIS_PORT ? Number(env.REDIS_PORT) : undefined,
		host: env.REDIS_HOST,
		reconnectStrategy: Number(env.REDIS_RECONNECT_COUNT),
	},
};
