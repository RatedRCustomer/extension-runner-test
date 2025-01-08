import { JobEntity } from '../../database';

export type JobMessage = Pick<
	JobEntity,
	'id' | 'name' | 'interval' | 'enabled' | 'app'
>;
