import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum } from '../../../configs';
import { RoutingKey, UserAppPermissions } from '../types';
import {
	AccountOptions,
	BaseEntity,
	Conditions,
	DownloadUrlOptions,
	DownloadUrlResult,
	QueryOptions,
	SelectManyOptions,
	TokenPayload,
	UpdateOptions,
	UploadUrlOptions,
	UploadUrlResult,
	CopyInstanceDataType,
} from '@suppa/sdk';
import { DeepPartial } from 'typeorm';
import { CacheService } from '../../cache';
import { isNumber } from 'class-validator';
import { amqpRequest } from '../helpers';

const MESSAGE_TIMEOUT = 10_000;

@Injectable()
export class AmqpApplicationsService {
	constructor(
		private readonly amqpConnection: AmqpConnection,
		private readonly cacheService: CacheService,
	) {}

	async getUserAppPermissions(
		tokenPayload: TokenPayload,
	): Promise<UserAppPermissions> {
		return amqpRequest<UserAppPermissions>(this.amqpConnection, {
			exchange: ExchangeEnum.Applications,
			routingKey: RoutingKey.Permissions,
			timeout: MESSAGE_TIMEOUT,
			payload: tokenPayload,
		});
	}

	async select<Entity extends BaseEntity = any>(
		selectOptions: SelectManyOptions<Entity>,
		queryOptions: QueryOptions,
	): Promise<Entity[]> {
		const cacheTimeout = isNumber(selectOptions.cache)
			? selectOptions.cache
			: undefined;
		const cacheKey = cacheTimeout
			? this.cacheService.getHashKey({
					selectOptions,
					queryOptions,
				})
			: undefined;
		const cachedResult = cacheKey
			? await this.cacheService.get<Entity[]>(cacheKey)
			: undefined;

		if (cachedResult) return cachedResult;

		const result = await amqpRequest<Entity[]>(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.Select,
			timeout: MESSAGE_TIMEOUT,
			payload: selectOptions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});

		if (cacheTimeout && cacheKey) {
			await this.cacheService.set(cacheKey, result, cacheTimeout);
		}

		return result;
	}

	async update<Entity extends BaseEntity = any>(
		updateOptions: UpdateOptions<Entity>,
		queryOptions: QueryOptions,
	): Promise<Entity[]> {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.Update,
			timeout: MESSAGE_TIMEOUT,
			payload: updateOptions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async insert<Entity extends BaseEntity = any>(
		entities: DeepPartial<Entity>,
		queryOptions: QueryOptions,
	): Promise<(DeepPartial<Entity> & { id: number; createdAt: string })[]> {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.Insert,
			timeout: MESSAGE_TIMEOUT,
			payload: { fields: entities },
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async remove<Entity extends BaseEntity = any>(
		conditions: Conditions<Entity>,
		queryOptions: QueryOptions,
	): Promise<Pick<DeepPartial<Entity>, 'id' | 'updatedAt' | 'deletedAt'>[]> {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.Remove,
			timeout: MESSAGE_TIMEOUT,
			payload: conditions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async restore<Entity extends BaseEntity = any>(
		conditions: Conditions<Entity>,
		queryOptions: QueryOptions,
	): Promise<Pick<DeepPartial<Entity>, 'id' | 'updatedAt'>[]> {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.Restore,
			timeout: MESSAGE_TIMEOUT,
			payload: conditions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async getUploadLinks(
		uploadUrls: UploadUrlOptions[],
		queryOptions: QueryOptions,
	): Promise<UploadUrlResult[]> {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.GetUploadLinks,
			timeout: MESSAGE_TIMEOUT,
			payload: uploadUrls,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async getDownloadLink(
		downloadUrls: DownloadUrlOptions[],
		queryOptions: QueryOptions,
	): Promise<DownloadUrlResult[]> {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.GetDownloadLink,
			timeout: MESSAGE_TIMEOUT,
			payload: downloadUrls,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async createAccount(
		accountOptions: AccountOptions,
		queryOptions: QueryOptions,
	) {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.AuthService,
			routingKey: RoutingKey.CreateAccount,
			timeout: MESSAGE_TIMEOUT,
			payload: accountOptions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async isAccountExists(username: string, queryOptions: QueryOptions) {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.AuthService,
			routingKey: RoutingKey.IsAccountExists,
			timeout: MESSAGE_TIMEOUT,
			payload: { username },
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async addExistAccount(username: string, queryOptions: QueryOptions) {
		return amqpRequest(this.amqpConnection, {
			exchange: ExchangeEnum.AuthService,
			routingKey: RoutingKey.AddExistAccount,
			timeout: MESSAGE_TIMEOUT,
			payload: { username },
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async copyInstance<Entity extends BaseEntity = any>(
		instanceId: number,
		body: CopyInstanceDataType,
		queryOptions: QueryOptions,
	): Promise<Entity> {
		return amqpRequest<Entity>(this.amqpConnection, {
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: RoutingKey.DataCopyInstance,
			timeout: MESSAGE_TIMEOUT,
			payload: { instanceId, body },
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	private queryOptionsToHeaders(queryOptions: QueryOptions) {
		const { tokenPayload, sudo, traceId, entityName, customData } =
			queryOptions;

		return {
			'token-payload': JSON.stringify(tokenPayload),
			'custom-data': JSON.stringify(customData),
			'entity-name': entityName,
			'trace-id': traceId,
			sudo,
		};
	}
}
