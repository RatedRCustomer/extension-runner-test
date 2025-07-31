import { Module } from '@nestjs/common';
import { HealthController } from './controllers';
import { RabbitMQHealthIndicator } from './indicators';
import { TerminusModule } from '@nestjs/terminus';
import { RedisHealthModule } from '@nestjs-modules/ioredis';
import { RabbitMqModule } from '../../common';

@Module({
	imports: [RabbitMqModule, TerminusModule, RedisHealthModule],
	controllers: [HealthController],
	providers: [RabbitMQHealthIndicator],
})
export class HealthModule {}
