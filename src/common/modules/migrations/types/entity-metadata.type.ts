export interface EntityMetadata {
	entity: { name: string; parentEntityName: string };
	fields: EntityMetadataFields[];
}

export interface EntityMetadataFields {
	name: string;
	type: string;
}
