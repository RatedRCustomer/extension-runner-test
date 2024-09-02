import { Controller, Inject, OnModuleInit } from '@nestjs/common';
import { ClientGrpc, GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import {
	IEntityDataService,
	ISignInRequest,
	ISignUpRequest,
} from '@suppa/proto-definitions';
import { Empty } from 'google-protobuf/google/protobuf/empty_pb';

const SERVICE = 'AuthService';
const ENTITY_SERVICE = 'EntityDataService';

@Controller()
export class AuthController implements OnModuleInit {
	private entityDataService: IEntityDataService;

	constructor(
		@Inject('ENTITY_BUILDER_PACKAGE') private readonly client: ClientGrpc,
	) {}

	onModuleInit(): void {
		this.entityDataService =
			this.client.getService<IEntityDataService>(ENTITY_SERVICE);
	}

	@GrpcMethod(SERVICE, 'SignIn')
	async signIn(data: ISignInRequest) {
		const { username, password, tenantId } = data;

	}

	@GrpcMethod(SERVICE, 'SignUp')
	async signUp(data: ISignUpRequest) {
	}

	@GrpcMethod(SERVICE, 'RefreshToken')
	async refreshToken(
		data: Empty,
		metadata: Metadata,
	) {
		const [refreshToken] = metadata.get('refreshToken') as string[];
	}
}
