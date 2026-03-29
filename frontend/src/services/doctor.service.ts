import api from './api';

export interface DoctorStats {
    total_validations: number;
    accurate_count: number;
    recent_validations: any[];
}

export interface PendingRecord {
    id: number;
    created_at: string;
    disease_type: string;
    patient_name: string;
    patient_email: string;
    level: string | null;
}

export interface PendingRecordsResponse {
    count: number;
    results: PendingRecord[];
}

export const doctorService = {
    async getDashboard(): Promise<DoctorStats> {
        const response = await api.get<DoctorStats>('/api/doctor/dashboard');
        return response.data;
    },

    async getPendingRecords(limit: number = 50): Promise<PendingRecordsResponse> {
        const response = await api.get<PendingRecordsResponse>('/api/doctor/pending-records', {
            params: { limit }
        });
        return response.data;
    }
};
