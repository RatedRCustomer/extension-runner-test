export enum ApplicationRoutingKey {
	// Runtime
	RuntimeStart = 'runtime.start',
	RuntimeStop = 'runtime.stop',

	// Hooks
	HookBefore = 'hook.before',
	HookAfter = 'hook.after',

	// Jobs
	JobUpdate = 'job.update',
	JobSchedule = 'job.schedule',
	JobRun = 'job.run',
	JobStop = 'job.stop',
}
