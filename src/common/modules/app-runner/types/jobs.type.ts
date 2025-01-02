import { JobEntity } from '../../database';

export interface JobExtended extends JobEntity {
	lastStart?: string;
}
