const env = process.env;

export const entityBuilderConfig = {
	url: env.ENTITY_BUILDER_URL || 'http://localhost:8080',
};
