import { AmqpConnection, RequestOptions } from '@golevelup/nestjs-rabbitmq';
import { HttpException, HttpStatus } from '@nestjs/common';

export const amqpRequest = async <T>(
	amqpConnection: AmqpConnection,
	requestOptions: RequestOptions,
): Promise<T> => {
	const response: { error?: any; result: T } = await amqpConnection.request({
		timeout: 30000,
		...requestOptions,
	});

	if (response.error)
		throw new HttpException(
			response.error,
			response.error.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
		);

	return response.result;
};
