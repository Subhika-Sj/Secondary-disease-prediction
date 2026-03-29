import api from './api';

export interface AdminDashboardStats {
    total_users: number;
    total_predictions: number;
    total_hospitals: number;
    unverified_hospital_entries: number;
}

export interface PatientListItem {
    id: number;
    full_name: string;
    email: string;
    role: string;
    age?: number;
    gender?: string;
    blood_group?: string;
    city?: string;
    created_at: string;
}

export interface PatientsResponse {
    count: number;
    results: PatientListItem[];
}

export interface PatientDetail {
    user: {
        id: number;
        full_name: string;
        email: string;
        role: string;
    };
    profile: any; // We can use the Profile interface from profile.service if exported
}

export interface AdminHospital {
    id: number;
    name: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    phone: string;
    lat: number;
    lon: number;
    specialties: string[];
}

export interface AdminHospitalsResponse {
    count: number;
    results: AdminHospital[];
}

export interface UnverifiedHospitalRequest {
    hospital_name: string;
    count: number;
}

export interface HospitalRequestsResponse {
    results: UnverifiedHospitalRequest[];
}

export const adminService = {
    // Dashboard
    async getDashboard(): Promise<AdminDashboardStats> {
        const response = await api.get<AdminDashboardStats>('/api/admin/dashboard');
        return response.data;
    },

    // Patients
    async getPatients(
        limit: number = 50,
        search: string = '',
        gender: string = '',
        bloodGroup: string = ''
    ): Promise<PatientsResponse> {
        const response = await api.get<PatientsResponse>(`/api/admin/patients`, {
            params: {
                limit,
                search,
                gender: gender || undefined,
                blood_group: bloodGroup || undefined
            }
        });
        return response.data;
    },

    async getPatient(userId: number): Promise<PatientDetail> {
        const response = await api.get<PatientDetail>(`/api/admin/patients/${userId}`);
        return response.data;
    },

    async getPatientHistory(userId: number, limit: number = 20): Promise<any> {
        const response = await api.get(`/api/admin/patients/${userId}/history`, {
            params: { limit }
        });
        return response.data; // Using 'any' for now since history shape might vary
    },

    // Hospitals (Verified)
    async getHospitals(limit: number = 100, search: string = ''): Promise<AdminHospitalsResponse> {
        const response = await api.get<AdminHospitalsResponse>(`/api/admin/hospitals`, {
            params: { limit, search }
        });
        return response.data;
    },

    async createHospital(data: Omit<AdminHospital, 'id'>): Promise<{ message: string; hospital_id: number }> {
        const response = await api.post<{ message: string; hospital_id: number }>('/api/admin/hospitals', data);
        return response.data;
    },

    async getHospitalPatients(hospitalId: number): Promise<any> { // Replace 'any' with proper linked patients interface
        const response = await api.get(`/api/admin/hospitals/${hospitalId}/patients`);
        return response.data;
    },

    // Hospital Requests (Unverified)
    async getHospitalRequests(limit: number = 50): Promise<HospitalRequestsResponse> {
        const response = await api.get<HospitalRequestsResponse>(`/api/admin/hospital-requests`, {
            params: { limit }
        });
        return response.data;
    },

    // Doctors
    async getDoctors(limit: number = 50, search: string = ''): Promise<PatientsResponse> {
        const response = await api.get<PatientsResponse>(`/api/admin/doctors`, {
            params: { limit, search }
        });
        return response.data;
    },

    async createDoctor(data: any): Promise<{ message: string; user_id: number }> {
        const response = await api.post<{ message: string; user_id: number }>('/api/admin/doctors', data);
        return response.data;
    },

    // Feedbacks
    async getFeedbacks(limit: number = 50): Promise<any> {
        const response = await api.get(`/api/admin/feedbacks`, {
            params: { limit }
        });
        return response.data;
    },

    // Doctor Activity
    async getDoctorActivity(doctorId: number, limit: number = 50): Promise<any> {
        const response = await api.get(`/api/admin/doctors/${doctorId}/activity`, {
            params: { limit }
        });
        return response.data;
    }
};
