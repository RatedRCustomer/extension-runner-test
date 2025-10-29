import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AmqpConnection, RequestOptions } from '@golevelup/nestjs-rabbitmq';
import { ExchangeEnum } from '../../../configs';
import { UserAppPermissions } from '../types';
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

const MESSAGE_TIMEOUT = 10_000;

enum QueryRoutingKey {
	Select = 'data.select',
	Update = 'data.update',
	Insert = 'data.insert',
	Remove = 'data.remove',
	Restore = 'data.restore',
	GetDownloadLink = 'get-download-link',
	GetUploadLinks = 'get-upload-links',
	Permissions = 'permissions',
	CreateAccount = 'create-account',
	AddExistAccount = 'add-exist-account',
	IsAccountExists = 'is-account-exists',
	DataCopyInstance = 'data.copy-instance',
}

@Injectable()
export class AmqpApplicationsService {
	constructor(
		private readonly amqpConnection: AmqpConnection,
		private readonly cacheService: CacheService,
	) {}

	async getUserAppPermissions(
		tokenPayload: TokenPayload,
	): Promise<UserAppPermissions> {
		return this.amqpRequest<UserAppPermissions>({
			exchange: ExchangeEnum.Applications,
			routingKey: QueryRoutingKey.Permissions,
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

		const result = await this.amqpRequest<Entity[]>({
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: QueryRoutingKey.Select,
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
		return this.amqpRequest({
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: QueryRoutingKey.Update,
			timeout: MESSAGE_TIMEOUT,
			payload: updateOptions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async insert<Entity extends BaseEntity = any>(
		entities: DeepPartial<Entity>,
		queryOptions: QueryOptions,
	): Promise<(DeepPartial<Entity> & { id: number; createdAt: string })[]> {
		return this.amqpRequest({
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: QueryRoutingKey.Insert,
			timeout: MESSAGE_TIMEOUT,
			payload: { fields: entities },
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async remove<Entity extends BaseEntity = any>(
		conditions: Conditions<Entity>,
		queryOptions: QueryOptions,
	): Promise<Pick<DeepPartial<Entity>, 'id' | 'updatedAt' | 'deletedAt'>[]> {
		return this.amqpRequest({
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: QueryRoutingKey.Remove,
			timeout: MESSAGE_TIMEOUT,
			payload: conditions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async restore<Entity extends BaseEntity = any>(
		conditions: Conditions<Entity>,
		queryOptions: QueryOptions,
	): Promise<Pick<DeepPartial<Entity>, 'id' | 'updatedAt'>[]> {
		return this.amqpRequest({
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: QueryRoutingKey.Restore,
			timeout: MESSAGE_TIMEOUT,
			payload: conditions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async getUploadLinks(
		uploadUrls: UploadUrlOptions[],
		queryOptions: QueryOptions,
	): Promise<UploadUrlResult[]> {
		return this.amqpRequest({
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: QueryRoutingKey.GetUploadLinks,
			timeout: MESSAGE_TIMEOUT,
			payload: uploadUrls,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async getDownloadLink(
		downloadUrls: DownloadUrlOptions[],
		queryOptions: QueryOptions,
	): Promise<DownloadUrlResult[]> {
		return this.amqpRequest({
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: QueryRoutingKey.GetDownloadLink,
			timeout: MESSAGE_TIMEOUT,
			payload: downloadUrls,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async createAccount(
		accountOptions: AccountOptions,
		queryOptions: QueryOptions,
	) {
		return this.amqpRequest({
			exchange: ExchangeEnum.AuthService,
			routingKey: QueryRoutingKey.CreateAccount,
			timeout: MESSAGE_TIMEOUT,
			payload: accountOptions,
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async isAccountExists(username: string, queryOptions: QueryOptions) {
		return this.amqpRequest({
			exchange: ExchangeEnum.AuthService,
			routingKey: QueryRoutingKey.IsAccountExists,
			timeout: MESSAGE_TIMEOUT,
			payload: { username },
			headers: this.queryOptionsToHeaders(queryOptions),
		});
	}

	async addExistAccount(username: string, queryOptions: QueryOptions) {
		return this.amqpRequest({
			exchange: ExchangeEnum.AuthService,
			routingKey: QueryRoutingKey.AddExistAccount,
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
		return this.amqpRequest<Entity>({
			exchange: ExchangeEnum.EntityBuilder,
			routingKey: QueryRoutingKey.DataCopyInstance,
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

	private async amqpRequest<T>(requestOptions: RequestOptions): Promise<T> {
		const response: { error?: any; result: T } =
			await this.amqpConnection.request({
				timeout: 30000,
				...requestOptions,
			});

		if (response.error)
			throw new HttpException(
				response.error,
				response.error.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
			);

		return response.result;
	}
}
