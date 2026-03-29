import api from './api';

export interface Profile {
    user_id: number;
    age: number;
    gender: string;
    height_cm: number;
    weight_kg: number;
    city: string;
    location_enabled: boolean;
    interested_modules: string[];
}

export interface DashboardData {
    user: { id: number; full_name: string; email: string };
    profile: Partial<Profile>;
    stats: { total_predictions: number; last_disease: string | null };
    recent_predictions: any[];
}

export const profileService = {
    async saveOnboarding(data: Partial<Profile>) {
        const response = await api.post('/api/profile/onboarding', data);
        return response.data;
    },

    async getMe(): Promise<{ user: any; profile: any }> {
        const response = await api.get('/api/profile/me');
        return response.data;
    },

    async updateMe(data: any): Promise<any> {
        const response = await api.put('/api/profile/me', data);
        return response.data;
    },

    async getDashboard(): Promise<DashboardData> {
        const response = await api.get<DashboardData>('/api/dashboard');
        return response.data;
    }
};
