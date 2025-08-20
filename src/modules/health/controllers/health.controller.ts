import { Controller, Get } from '@nestjs/common';
import {
	DiskHealthIndicator,
	HealthCheck,
	HealthCheckService,
	MemoryHealthIndicator,
	TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { RabbitMQHealthIndicator } from '../indicators';
import { totalmem } from 'os';
import { Public } from '../../../common';

const TOTAL_MEMORY = totalmem(); // у байтах
const NINETY_PRECENT = TOTAL_MEMORY * 0.9;

@Controller('health')
export class HealthController {
	constructor(
		private readonly health: HealthCheckService,
		private readonly diskIndicator: DiskHealthIndicator,
		private readonly memoryIndicator: MemoryHealthIndicator,
		private readonly rabbitmqIndicator: RabbitMQHealthIndicator,
		private readonly typeOrmIndicator: TypeOrmHealthIndicator,
	) {}

	@Get()
	@Public()
	@HealthCheck()
	check() {
		return this.health.check([
			() =>
				this.diskIndicator.checkStorage('storage', {
					path: '/',
					thresholdPercent: 0.8,
				}),
			() => this.memoryIndicator.checkRSS('memory_rss', NINETY_PRECENT),
			() => this.rabbitmqIndicator.isHealthy('rabbitmq'),
			() => this.typeOrmIndicator.pingCheck('database'),
		]);
	}
}
