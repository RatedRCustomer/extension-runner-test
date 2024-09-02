import { Catch, RpcExceptionFilter, ArgumentsHost } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Metadata, ServerUnaryCall, status } from '@grpc/grpc-js';
import { serverErrorToStatus } from '@grpc/grpc-js/build/src/server-call';

@Catch(Error)
export class RpcErrorFilter implements RpcExceptionFilter<RpcException> {
	catch(exception: RpcException | Error, host: ArgumentsHost): any {
		const call: ServerUnaryCall<any, any> = host.getArgByIndex(2);
		const metadata: Metadata = host.getArgByIndex(1);

		call.emit('error', serverErrorToStatus(exception));
	}
}
