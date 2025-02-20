export type BeforeQueryHook<TQuery = any> = (
	tableName: string,
	query: TQuery,
	accountInfo?: any,
) => Promise<TQuery>;

export type AfterQueryHook<TRes extends Record<string, any> = any> = (
	tableName: string,
	result: TRes[],
	accountInfo?: any,
) => Promise<TRes[]>;

export type BeforeQueryHooks = Record<HookName, BeforeQueryHook[] | undefined>;

export type AfterQueryHooks = Record<HookName, AfterQueryHook[] | undefined>;

export type HookName = 'select' | 'update' | 'insert';
