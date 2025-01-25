const env = process.env;

export const appConfig = {
	nodeEnv: env.NODE_ENV || 'development',
	name: env.APP_NAME,
	secret: env.APP_SECRET || 'secret',
	server: {
		port: Number(env.HTTP_SERVER_PORT || 8091),
	},
	secretKey: env.APP_SECRET || 'secret',
};
