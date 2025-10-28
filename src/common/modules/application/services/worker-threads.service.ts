import {
	Injectable,
	InternalServerErrorException,
	Logger,
} from '@nestjs/common';
import { Worker } from 'worker_threads';
import path from 'path';
import { applicationConfig } from '../../../configs';
import type { URL } from 'node:url';

@Injectable()
export class WorkerThreadsService {
	runWorker(mainPath: string | URL, options: any): Promise<Worker> {
		const logger = new Logger(
			`[${options.appEntity.id}] ${options.appEntity.name}`,
		);

		const { maxYoungGenerationSizeMb, maxOldGenerationSizeMb } =
			applicationConfig;

		return new Promise<Worker>((resolve, reject) => {
			const worker = new Worker(mainPath, {
				resourceLimits: {
					maxYoungGenerationSizeMb,
					maxOldGenerationSizeMb,
				},
				env: {
					...process.env,
					NODE_PATH: path.resolve(options.env.cwd, 'node_modules'),
				},
				workerData: options,
				stdout: true,
				stderr: true,
			});

			worker.once('online', () => {
				logger.log(`Worker: ${worker.threadId} is online.`);
			});

			worker.once('message', (message) => {
				const { requestId, error } = message;

				if (!requestId || requestId === 0) {
					if (error) {
						logger.error(
							`Worker "${worker.threadId}" error: ${error.message}`,
							error.stack,
						);

						reject(new InternalServerErrorException(error));
					} else resolve(worker);
				}
			});

			worker.on('error', (error) => {
				logger.error(
					`Worker "${worker.threadId}" error: ${error?.message}`,
					error.stack,
				);
			});

			worker.stdout.on('data', (chunk) => {
				const line = chunk.toString();

				if (line.startsWith('[DEBUG]'))
					logger.debug(chunk.toString().replace('[DEBUG]', ''));
				else logger.log(chunk.toString());
			});

			worker.stderr.on('data', (chunk: any, stack: any) => {
				this.logStdErr(logger, chunk);
			});
		});
	}

	private logStdErr(logger: Logger, chunk: Buffer): void {
		const raw = chunk.toString();

		try {
			const logPayload = JSON.parse(raw);

			if (typeof logPayload === 'string') {
				logger.error({ message: logPayload });
			} else if (typeof logPayload === 'object' && logPayload !== null) {
				const { message, stack, ...rest } = logPayload;

				logger.error({ message, ...rest }, stack);
			}

			return;
		} catch {
			// Не JSON
		}

		const stackStartIndex = raw.indexOf('\n    at ');
		const stack =
			stackStartIndex !== -1 ? raw.slice(stackStartIndex) : undefined;
		const message =
			stackStartIndex !== -1 ? raw.slice(0, stackStartIndex) : raw;

		logger.error({ message: message.trim(), stack });
	}
}
