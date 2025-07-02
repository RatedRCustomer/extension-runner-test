import { JobEntity } from '../../database';

export type JobMessage = JobMessageDefault | JobMessageCancel;

export interface JobMessageCancel {
	type: JobSchedulerType.Cancel;
	data: number;
}

export interface JobMessageDefault {
	type: Exclude<JobSchedulerType, JobSchedulerType.Cancel>;
	data: JobEntity;
}

export enum JobSchedulerType {
	Schedule = 'schedule',
	Update = 'update',
	Cancel = 'cancel',
}
