export interface IAccountInfo {
	accountId: number;
	username: string;
	tenant: {
		id: number;
		schema: string;
	};
	domain: string;
	appSecretKey?: string;
}
