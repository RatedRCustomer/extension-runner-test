import { validateStringEnv } from '../utils';

const env = process.env;

validateStringEnv('NODE_ENV', env.NODE_ENV);
validateStringEnv('HTTP_SERVER_PORT', env.HTTP_SERVER_PORT);

export const appConfig = {
	nodeEnv: env.NODE_ENV || 'development',
	name: env.APP_NAME,
	server: {
		port: Number(env.HTTP_SERVER_PORT || 8091),
	},
};
