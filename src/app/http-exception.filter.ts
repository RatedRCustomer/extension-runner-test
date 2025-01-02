import {
	ArgumentsHost,
	Catch,
	ExceptionFilter,
	HttpException,
	HttpStatus,
	Logger,
} from '@nestjs/common';
import { Metadata } from '@grpc/grpc-js';
import { serverErrorToStatus } from '@grpc/grpc-js/build/src/server-call';
import { FastifyReply, FastifyRequest } from 'fastify';

@Catch(Error)
export class HttpExceptionFilter implements ExceptionFilter {
	catch(
		exception: (Error & { code: number; details: string }) | HttpException,
		host: ArgumentsHost,
	): void {
		if (host.getType() === 'rpc') {
			const rpc = host.switchToRpc();
			const metadata = rpc.getContext<Metadata>();
			const data = rpc.getData();

			const { traceId, errorResponse } =
				HttpExceptionFilter.prepareRpcError(
					metadata,
					exception as Error & { code: number; details: string },
				);

			HttpExceptionFilter.logError(
				traceId,
				{ data, metadata: metadata.toJSON() },
				errorResponse,
				exception.stack,
			);

			throw exception;
		} else if (host.getType() === 'http') {
			const ctx = host.switchToHttp();
			const request = ctx.getRequest<FastifyRequest>();
			const response = ctx.getResponse<FastifyReply>();

			const { traceId, errorResponse, status } =
				HttpExceptionFilter.prepareHttpError(exception, request);

			HttpExceptionFilter.logError(
				traceId || null,
				{
					url: request.url,
					headers: request.headers,
					params: request.params,
					body: request.body,
				},
				errorResponse,
				exception.stack,
			);

			response.status(status).send(errorResponse);
		}

		throw exception;
	}

	private static prepareRpcError(
		metadata: Metadata,
		exception: Error & { code: number; details: string },
	): { traceId: string | null; errorResponse: object } {
		const traceId = (metadata.get('traceId')?.[0] as string) || null;
		const errorResponse = serverErrorToStatus(exception);
		errorResponse.metadata = undefined;
		return { traceId, errorResponse };
	}

	private static prepareHttpError(
		exception: (Error & { code: number; details: string }) | HttpException,
		request: FastifyRequest,
	): { traceId: string | undefined; errorResponse: any; status: number } {
		const { body, headers, params, url } = request;
		const traceId = headers['trace-id'] as string | undefined;

		const isHttpException = exception instanceof HttpException;
		const errorResponse = isHttpException
			? exception.getResponse()
			: {
					statusCode: exception.code,
					message: [exception.details],
					timestamp: new Date().toISOString(),
				};
		const status = isHttpException
			? exception.getStatus()
			: HttpStatus.INTERNAL_SERVER_ERROR;

		return { traceId, errorResponse, status };
	}

	private static logError(
		traceId: string | null,
		requestDetails: object,
		errorResponse: any,
		stack?: string,
	) {
		Logger.error(
			{
				traceId,
				request: requestDetails,
				exception: errorResponse,
			},
			stack,
		);
	}
}
