import { RedisOptions } from 'ioredis';
import { validateStringEnv } from '../utils';

const env = process.env;

validateStringEnv('REDIS_USER ', env.REDIS_USER);
validateStringEnv('REDIS_PASSWORD ', env.REDIS_PASSWORD);
validateStringEnv('REDIS_DATABASE ', env.REDIS_DATABASE);
validateStringEnv('REDIS_PORT ', env.REDIS_PORT);
validateStringEnv('REDIS_HOST ', env.REDIS_HOST);
validateStringEnv('REDIS_RECONNECT_COUNT ', env.REDIS_RECONNECT_COUNT);

export const redisConfig: RedisOptions = {
	host: env.REDIS_HOST,
	port: env.REDIS_PORT ? Number(env.REDIS_PORT) : undefined,
	username: env.REDIS_USER,
	password: env.REDIS_PASSWORD,
	db: Number(env.REDIS_DATABASE),
	maxLoadingRetryTime: Number(env.REDIS_RECONNECT_COUNT),
};

console.log(redisConfig);
