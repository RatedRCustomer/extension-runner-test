import { Application } from '@suppa/sdk';

export type ApplicationWithSchema = Application & {
	schema: string;
};
