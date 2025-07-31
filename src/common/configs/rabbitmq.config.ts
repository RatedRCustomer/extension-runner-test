import { validateStringEnv } from '../utils';

const { env } = process;

validateStringEnv('RABBIT_USER ', env.RABBIT_USER);
validateStringEnv('RABBIT_PASSWORD ', env.RABBIT_PASSWORD);
validateStringEnv('RABBIT_HOST ', env.RABBIT_HOST);
validateStringEnv('RABBIT_PORT ', env.RABBIT_PORT);

export const rabbitConfig = {
	// vhost: env.RABBIT_VHOST,
	url: `amqp://${env.RABBIT_USER}:${env.RABBIT_PASSWORD}@${env.RABBIT_HOST}:${env.RABBIT_PORT}`,
	host: env.RABBIT_HOST,
	port: Number(env.RABBIT_PORT),
	user: env.RABBIT_USER,
	password: env.RABBIT_PASSWORD,
	prefetchCount: Number(env.RABBIT_PREFETCH_COUNT) || 0,
};

export enum RabbitQueuesEnum {
	BeforeQuery = 'extension-runner.before-query',
	AfterQuery = 'extension-runner.after-query',
}

export enum ExchangeEnum {
	JobScheduler = 'extension-runner.job-scheduler',
	QueryHooks = 'query-hooks',
	Applications = 'applications',
	EntityBuilder = 'entity-builder',
	AuthService = 'auth-service',
}

export enum ExchangeTypeEnum {
	Direct = 'direct',
	Fanout = 'fanout',
	Headers = 'headers',
	Topic = 'topic',
}
