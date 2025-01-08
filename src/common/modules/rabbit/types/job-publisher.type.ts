import { JobEntity } from '../../database';

export type JobMessage = JobMessageDefault | JobMessageCancel;

export interface JobMessageCancel {
	type: JobSchedulerType.Cancel;
	data: number;
}

export interface JobMessageDefault {
	type: Exclude<JobSchedulerType, JobSchedulerType.Cancel>;
	data: JobProps;
}

export type JobProps = Pick<
	JobEntity,
	'id' | 'name' | 'interval' | 'enabled' | 'app'
>;

export enum JobSchedulerType {
	Schedule = 'schedule',
	Update = 'update',
	Cancel = 'cancel',
}
