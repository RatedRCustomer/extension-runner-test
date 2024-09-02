import { Metadata, status } from '@grpc/grpc-js';

export class gRpcException extends Error {
	constructor(
		message?: string,
		readonly code: status = status.UNKNOWN,
		readonly metadata?: Metadata,
	) {
		super(message);
	}
}

export class gRpcPermissionDeniedException extends gRpcException {
	constructor(message?: string, metadata?: Metadata) {
		super(message, status.PERMISSION_DENIED, metadata);
	}
}

export class gRpcUnauthenticatedException extends gRpcException {
	constructor(message?: string, metadata?: Metadata) {
		super(message, status.UNAUTHENTICATED, metadata);
	}
}
