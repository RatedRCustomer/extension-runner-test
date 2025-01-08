export enum ExchangeEnum {
	JobSchedule = 'extension-runner-job-schedule',
	JobUpdate = 'extension-runner-job-update',
	JobCancel = 'extension-runner-job-cancel',
}

export enum ExchangeTypeEnum {
	Direct = 'direct',
	Fanout = 'fanout',
	Headers = 'headers',
	Topic = 'topic',
}
