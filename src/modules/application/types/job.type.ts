export type JobObject = {
	id: number;
	name: string;
	interval: string;
	appId: number;
	enabled: boolean;
	lastStart?: string;
};
