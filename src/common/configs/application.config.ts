import { validateStringEnv } from '../utils';

const env = process.env;

validateStringEnv('APP_YOUNG_HEAP_LIMIT_MB', env.APP_YOUNG_HEAP_LIMIT_MB);
validateStringEnv('APP_OLD_HEAP_LIMIT_MB', env.APP_OLD_HEAP_LIMIT_MB);

export const applicationConfig = {
	maxYoungGenerationSizeMb: Number(env.APP_YOUNG_HEAP_LIMIT_MB) || 64,
	maxOldGenerationSizeMb: Number(env.APP_OLD_HEAP_LIMIT_MB) || 256,
};
