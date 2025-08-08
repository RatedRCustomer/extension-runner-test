import {
	Injectable,
	InternalServerErrorException,
	Logger,
} from '@nestjs/common';
import { Worker } from 'worker_threads';
import path from 'path';
import { applicationConfig } from '../../../configs';

@Injectable()
export class WorkerThreadsService {
	runWorker(mainPath: string, options: any): Promise<Worker> {
		const logger = new Logger(`App "${options.appEntity.name}"`);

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
				logger.debug(`Worker ${worker.threadId} is online.`);
			});

			worker.once('message', (message) => {
				const { requestId, error } = message;

				if (!requestId || requestId === 0) {
					if (error) reject(new InternalServerErrorException(error));
					else resolve(worker);
				}
			});

			worker.on('error', (error) => {
				logger.error(
					`Worker "${worker.threadId}" error: ${error.message}`,
					error.stack,
				);
			});

			worker.stdout.on('data', (chunk) => {
				logger.debug(chunk.toString());
			});

			worker.stderr.on('data', (chunk) => {
				logger.error(chunk.toString());
			});
		});
	}
}
