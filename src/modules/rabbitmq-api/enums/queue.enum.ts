export enum QueuesEnum {
	HookBefore = 'application.hook.before',
	HookAfter = 'application.hook.after',
	JobRun = 'application.job.run',
	// Broadcast queues (pod-specific suffix will be added at runtime)
	RuntimeStart = 'application.runtime.start',
	RuntimeStop = 'application.runtime.stop',
	JobSchedule = 'application.job.schedule',
	JobUpdate = 'application.job.update',
	JobStop = 'application.job.stop',
}
