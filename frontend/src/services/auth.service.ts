import api from './api';

export interface User {
    id: number;
    full_name: string;
    email: string;
}

export interface AuthResponse {
    user_id: number;
    token: string;
    refresh_token: string;
    role: string;
}

export const authService = {
    async register(data: any): Promise<AuthResponse> {
        const response = await api.post<AuthResponse>('/api/auth/register', data);
        this.handleAuthResponse(response.data);
        return response.data;
    },

    async login(data: any): Promise<AuthResponse> {
        const response = await api.post<AuthResponse>('/api/auth/login', data);
        this.handleAuthResponse(response.data);
        return response.data;
    },

    async refresh(refreshToken: string): Promise<{ token: string }> {
        const response = await api.post<{ token: string }>('/api/auth/refresh', { refresh_token: refreshToken });
        localStorage.setItem('access_token', response.data.token);
        return response.data;
    },

    handleAuthResponse(data: AuthResponse) {
        localStorage.setItem('access_token', data.token);
        localStorage.setItem('refresh_token', data.refresh_token);
        localStorage.setItem('user_id', data.user_id.toString());
        localStorage.setItem('role', data.role);
    },

    logout() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user_id');
        localStorage.removeItem('role');
    },

    isAuthenticated(): boolean {
        return !!localStorage.getItem('access_token');
    },

    getRole(): string | null {
        return localStorage.getItem('role');
    }
};
