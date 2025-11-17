import { ApplicationJob } from '@suppa/sdk';
import { ApplicationWithSchema } from './application-with-schema.type';

export type JobWithSchema = ApplicationJob & {
	owner: ApplicationWithSchema;
};
