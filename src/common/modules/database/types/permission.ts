export namespace NPermission {
	export interface IFilter {
		field: string;
		value: any | any[];
		comparator: ComparatorEnum;
	}

	export interface IPermission {
		filterId: number;
		read: boolean;
		create: boolean;
		update: boolean;
		remove: boolean;
	}

	export enum ComparatorEnum {
		Equal = '=',
		Greater = '>',
		Less = '<',
		GreaterOrEqual = '>=',
		LessOrEqual = '<=',
		NotEqual = '!=',
		Like = 'like',
		In = 'in',
		NotIn = 'not in',
		Between = 'between',
		NotBetween = 'not between',
	}
}
