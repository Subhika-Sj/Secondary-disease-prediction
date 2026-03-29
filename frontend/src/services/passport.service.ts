import api from './api';

export const passportService = {
    exportPassport: async () => {
        const response = await api.get('/api/passport/export', {
            responseType: 'blob', // Important for PDF
        });
        return response.data;
    }
};
