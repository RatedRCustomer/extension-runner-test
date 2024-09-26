import { promises as fs } from 'fs';
import { join } from 'path';
import { Logger } from '@nestjs/common';

const getDirectories = async (source: string): Promise<string[]> => {
	try {
		const entries = await fs.readdir(source, { withFileTypes: true });
		return entries
			.filter((entry) => entry.isDirectory()) // Фильтрация только директорий
			.map((entry) => join(source, entry.name));
	} catch (error) {
		Logger.warn(`Failed to read directory: ${source}`);
		Logger.error(error);
		return [];
	}
};

const loadModuleClass = async (directory: string): Promise<any> => {
	try {
		const modulePath = join(directory, 'index.js');
		const module = await import(modulePath);
		if (module.default) {
			return module.default.default.map((obj: any) => new obj());
		}
	} catch (error) {
		Logger.error(`Failed to load module from ${directory}:`, error);
	}
	return [];
};

export const loadModules = async (baseDir: string): Promise<any[]> => {
	const directories = await getDirectories(baseDir);
	const moduleInstances = [];

	for (const directory of directories) {
		const instances = await loadModuleClass(directory);
		if (instances.length) {
			moduleInstances.push(...instances);
		}
	}

	return moduleInstances;
};
