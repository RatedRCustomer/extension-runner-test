import { utilities as nestWinstonModuleUtilities } from 'nest-winston';
import * as winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { WinstonModuleOptions } from 'nest-winston/dist/winston.interfaces';

const env = process.env;

export const winstonConfig: WinstonModuleOptions = {
	levels: {
		fatal: 0,
		error: 1,
		warn: 2,
		info: 3,
		debug: 4,
		verbose: 5,
	},
	transports: [
		new winston.transports.Console({
			format: winston.format.combine(
				winston.format.uncolorize(),
				winston.format.timestamp(),
				nestWinstonModuleUtilities.format.nestLike('AppName', {
					colors: true,
				}),
			),
			level: 'verbose',
		}),
		new DailyRotateFile({
			filename: env.LOGGER_FILENAME || 'app-%DATE%.log',
			dirname: env.LOGGER_DIRNAME || 'logs',
			datePattern: env.LOGGER_DATE_PATTERN || 'YYYY-MM-DD',
			maxSize: env.LOGGER_MAX_SIZE || '100m',
			maxFiles: env.LOGGER_MAX_FILE_LIVE || '10d',
			level: 'info',
			format: winston.format.combine(
				winston.format.uncolorize(),
				winston.format.timestamp(),
				winston.format.json(),
			),
		}),
	],
};
