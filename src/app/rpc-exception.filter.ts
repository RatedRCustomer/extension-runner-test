import {
	Catch,
	RpcExceptionFilter,
	ArgumentsHost,
	Logger,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import { serverErrorToStatus } from '@grpc/grpc-js/build/src/server-call';

@Catch(Error)
export class RpcErrorFilter implements RpcExceptionFilter<RpcException> {
	catch(exception: RpcException | Error, host: ArgumentsHost): any {
		if (host.getType() !== 'rpc') throw exception;

		const rpc = host.switchToRpc();
		const metadata = rpc.getContext<Metadata>();
		const data = rpc.getData();

		const traceId = metadata.get('traceId')?.[0] || null;
		const errorResponse = serverErrorToStatus(exception);
		errorResponse.metadata = undefined;

		Logger.error(
			{
				traceId,
				request: { data, metadata: metadata.toJSON() },
				exception: errorResponse,
			},
			exception.stack,
			undefined,
		);

		throw exception;
	}
}
