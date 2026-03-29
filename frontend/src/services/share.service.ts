import api from './api';
import axios from 'axios';

const BASE_URL = 'http://127.0.0.1:8000';

export interface SharedProfile {
    id: number;
    user_id: number;
    age: number;
    gender: string;
    full_name: string;
    blood_group: string;
    city?: string;
    phone?: string;
    address_line1?: string;
    address_line2?: string;
    state?: string;
    pincode?: string;
    emergency_name?: string;
    emergency_phone?: string;
    emergency_relation?: string;
    allergies?: string;
    chronic_conditions?: string;
    height_cm?: number;
    weight_kg?: number;
    [key: string]: any;
}

export const shareService = {
    createShareLink: async () => {
        const response = await api.post('/api/share/create');
        return response.data;
    },

    // Open Share Link (Public) - No auth required
    getSharedProfile: async (token: string): Promise<SharedProfile> => {
        // Creating a fresh axios instance or just using raw axios avoids the 
        // auth interceptor which might redirect to login on 401.
        const response = await axios.get(`${BASE_URL}/api/share/${token}`);
        return response.data;
    }
};
