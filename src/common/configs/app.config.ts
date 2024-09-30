const env = process.env;

export const appConfig = {
	nodeEnv: env.NODE_ENV || 'development',
	name: env.APP_NAME,
	secret: env.APP_SECRET || 'secret',
	server: {
		port: Number(env.SERVER_PORT || 2000),
	},
	secretKey: env.APP_SECRET || 'secret',
};
