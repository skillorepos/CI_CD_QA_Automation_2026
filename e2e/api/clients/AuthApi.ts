import type { Credentials, RegisterInput } from '../types';
import { BaseApi } from './BaseApi';

export class AuthApi extends BaseApi {
	register(body: RegisterInput | Record<string, unknown>) {
		return this.request.post('/api/auth/register', { data: body });
	}

	login(body: Credentials | Record<string, unknown>) {
		return this.request.post('/api/auth/login', { data: body });
	}

	logout() {
		return this.request.post('/api/auth/logout', { headers: this.headers });
	}

	me() {
		return this.request.get('/api/auth/me', { headers: this.headers });
	}
}
