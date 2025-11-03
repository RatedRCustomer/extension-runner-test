import { AppEntity } from '../modules';

export abstract class AppUtil {
	static getAppEnvs(appEntity: AppEntity): Record<string, unknown> {
		return (appEntity as AppEntity).envs?.reduce(
			(obj: Record<string, unknown>, item) => {
				obj[item.key] = item.value;

				return obj;
			},
			{},
		);
	}
}
