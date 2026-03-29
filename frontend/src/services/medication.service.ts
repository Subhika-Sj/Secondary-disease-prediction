import api from './api';

export interface Medication {
    id?: number;
    user_id?: number;
    medicine_name?: string; // from GET
    name?: string; // from POST
    dosage: string;
    schedule?: string; // POST body
    schedule_time?: string; // GET response
    notes: string;
    created_at?: string;
}

export const medicationService = {
    addMedication: async (data: { name: string; dosage: string; schedule: string; notes: string }) => {
        const response = await api.post('/api/medications/', data);
        return response.data;
    },

    getMedications: async (): Promise<Medication[]> => {
        const response = await api.get('/api/medications/');
        return response.data;
    }
};
