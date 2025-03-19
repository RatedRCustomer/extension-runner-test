import { JobEntity } from '../../database';

export type JobMessage = {
	type: JobSchedulerType;
	data: JobEntity;
};

export enum JobSchedulerType {
	Schedule = 'schedule',
	Update = 'update',
	Cancel = 'cancel',
}
