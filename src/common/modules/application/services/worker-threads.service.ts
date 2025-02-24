import {
	Injectable,
	InternalServerErrorException,
	Logger,
} from '@nestjs/common';
import { Worker } from 'worker_threads';
import path from 'path';

@Injectable()
export class WorkerThreadsService {
	runWorker(mainPath: string, options: any): Promise<Worker> {
		return new Promise<Worker>((resolve, reject) => {
			const worker = new Worker(mainPath, {
				resourceLimits: {
					maxYoungGenerationSizeMb: 64,
					maxOldGenerationSizeMb: 256,
				},
				env: {
					...process.env,
					NODE_PATH: path.resolve(options.env.cwd, 'node_modules'),
				},
				workerData: options,
				stdout: true,
				stderr: true,
			});

			worker.on('online', () => {
				Logger.debug(`Worker is online.`);
			});

			worker.once('message', (message) => {
				const { requestId, error } = message;

				if (requestId === 0) {
					if (error) reject(new InternalServerErrorException(error));
					else resolve(worker);
				}
			});

			worker.on('error', (error) => {
				Logger.error('Worker error:', error);
			});

			worker.on('exit', (code) => {
				Logger.warn(`Worker stop with code: ${code}`);
			});

			worker.stdout.on('data', (chunk) => {
				Logger.debug(chunk.toString(), `Worker "${worker.threadId}"`);
			});

			worker.stderr.on('data', (chunk) => {
				Logger.warn(chunk.toString(), `Worker "${worker.threadId}"`);
			});
		});
	}
}
