import axios from 'axios';
import api from './api';

export interface HospitalResult {
    name: string;
    address: string;
    lat: number;
    lon: number;
    city?: string;
    verified?: boolean;
    hospital_id?: number | null;
    specialties?: string[];
}

export interface NearbyHospitalsResponse {
    city: string;
    count: number;
    results: HospitalResult[];
}

export interface ForYouHospitalsResponse {
    city: string;
    radius: number;
    modules: string[];
    recent_diseases: string[];
    count: number;
    results: HospitalResult[];
}

export const hospitalService = {
    getNearbyHospitals: async (city: string, radius: number = 5000): Promise<NearbyHospitalsResponse> => {
        const response = await api.get<NearbyHospitalsResponse>('/api/hospitals/nearby', {
            params: { city, radius }
        });
        return response.data;
    },

    getForYouHospitals: async (radius: number = 5000, limit: number = 20): Promise<ForYouHospitalsResponse> => {
        const response = await api.get<ForYouHospitalsResponse>('/api/hospitals/for-you', {
            params: { radius, limit }
        });
        return response.data;
    },

    attachHospital: async (recordId: number, hospitalData: HospitalResult) => {
        const response = await api.post(`/api/records/${recordId}/hospital`, hospitalData);
        return response.data;
    },

    getCityFromCoords: async (lat: number, lon: number): Promise<string> => {
        try {
            const response = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
            const address = response.data?.address;
            if (address) {
                return address.city || address.town || address.village || address.county || address.state_district || '';
            }
            return '';
        } catch (error) {
            console.error('Failed to reverse geocode coordinates', error);
            return '';
        }
    },

    listHospitals: async (): Promise<HospitalResult[]> => {
        const response = await api.get<HospitalResult[]>('/api/hospitals/list');
        return response.data;
    }
};
