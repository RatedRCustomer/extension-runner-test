import { isString } from 'class-validator';

export const validateStringEnv = (
	name: string,
	value: string | undefined,
): string => {
	if (isString(value) && value.length) return value;

	throw new Error(`Environment variable ${name} is not set`);
};

export const validateJSONEnv = (
	name: string,
	value: string | undefined,
): any => {
	if (!value) throw Error(`Environment variable ${name} is not set`);

	try {
		return JSON.parse(value.replace(/'/g, ''));
	} catch (e) {
		throw Error(`Environment variable ${name} is not valid JSON`);
	}
};
