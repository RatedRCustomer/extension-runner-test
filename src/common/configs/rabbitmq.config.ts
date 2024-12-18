const { env } = process;

export const rabbitConfig = {
	// vhost: env.RABBIT_VHOST,
	url: `amqp://${env.RABBIT_USER}:${env.RABBIT_PASSWORD}@${env.RABBIT_HOST}:${env.RABBIT_PORT}`,
	host: env.RABBIT_HOST,
	port: Number(env.RABBIT_PORT),
	user: env.RABBIT_USER,
	password: env.RABBIT_PASSWORD,
	prefetchCount: Number(env.RABBIT_PREFETCH_COUNT) || 0,
};
