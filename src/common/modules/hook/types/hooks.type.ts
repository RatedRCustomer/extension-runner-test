export type TBeforeQueryHook<TQuery = any> = (
	tableName: string,
	query: TQuery,
	accountInfo?: any,
) => Promise<TQuery>;

export type TAfterQueryHook<TRes extends Record<string, any> = any> = (
	tableName: string,
	result: TRes[],
	accountInfo?: any,
) => Promise<TRes[]>;

export type TBeforeQueryHooks = Record<
	THookName,
	TBeforeQueryHook[] | undefined
>;

export type TAfterQueryHooks = Record<THookName, TAfterQueryHook[] | undefined>;

export type THookName = 'select' | 'update' | 'insert';
