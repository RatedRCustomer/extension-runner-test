import { Inject, Injectable } from '@nestjs/common';
import { EntityMetadata } from '../types';
import {
	createQueryOptionsMetadata,
	IEntityBuilderService,
} from '@suppa/proto-definitions';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

const SERVICE = 'EntityBuilderService';

@Injectable()
export class MigrationsService {
	private entityBuilderService: IEntityBuilderService;

	constructor(
		@Inject('ENTITY_BUILDER_PACKAGE') private readonly client: ClientGrpc,
	) {}

	onModuleInit(): void {
		this.entityBuilderService =
			this.client.getService<IEntityBuilderService>(SERVICE);
	}

	async runMigrations(
		entityMetadata: EntityMetadata[],
		schema: string,
	): Promise<any> {
		const metadata = createQueryOptionsMetadata({
			schema: schema,
			sudo: true,
			// @ts-ignore
			tokenPayload: null,
		});

		await firstValueFrom(
			this.entityBuilderService.createEntityBulk(
				{
					entities: entityMetadata.map((entityMetadata) => {
						const { entity, fields } = entityMetadata;
						return {
							name: entity.name,
							parentEntityName: entity.parentEntityName,
							fields,
						};
					}),
				},
				metadata,
			),
		);
	}
}
