import api from './api';

export interface AISummaryResponse {
    profile: any;
    custom_fields: any[];
    recent_predictions: any[];
    ai_summary: string;
}

export const aiService = {
    getSummary: async (): Promise<AISummaryResponse> => {
        const response = await api.get('/api/ai/summary');
        return response.data;
    },
    chatWithRecord: async (recordId: number, message: string): Promise<{ response: string }> => {
        const response = await api.post(`/api/ai/chat/${recordId}`, { message });
        return response.data;
    }
};
