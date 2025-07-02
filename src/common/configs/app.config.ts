import { validateStringEnv } from '../utils';

const env = process.env;

validateStringEnv('NODE_ENV', env.NODE_ENV);
validateStringEnv('SERVER_PORT', env.SERVER_PORT);

export const appConfig = {
	nodeEnv: env.NODE_ENV || 'development',
	name: env.APP_NAME,
	server: {
		port: Number(env.SERVER_PORT || 8091),
	},
};
