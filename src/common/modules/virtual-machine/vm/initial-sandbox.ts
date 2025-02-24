import {
	METHOD_METADATA,
	PATH_METADATA,
	ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants';
import { DiscoveryService, NestFactory } from '@nestjs/core';
import {
	EXTENSION_METADATA_KEY,
	HOOK_METADATA_KEY,
	JOB_HOOK_METADATA_KEY,
	JOB_METADATA_KEY,
} from '@suppa/sdk';

export const HTTP_METHODS = [
	'GET',
	'POST',
	'PUT',
	'DELETE',
	'PATCH',
	'ALL',
] as const;

// export const initialSandbox = (env?: Record<string, any>) => ({
// 	require,
// 	module: {},
// 	exports: {},
// 	process: { env: env || {} },
// 	controllers: {},
// 	extensions: [],
// 	jobs: [],
// 	console,
// 	NestFactory,
// 	EXTENSION_METADATA_KEY,
// 	JOB_METADATA_KEY,
// 	JOB_HOOK_METADATA_KEY,
// 	HOOK_METADATA_KEY,
// 	Reflect,
// 	DiscoveryService,
// 	PATH_METADATA,
// 	METHOD_METADATA,
// 	HTTP_METHODS,
// 	ROUTE_ARGS_METADATA,
// });
