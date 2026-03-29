import api from './api';

export const emergencyService = {
    getQR: async () => {
        const response = await api.get('/api/emergency/qr', {
            responseType: 'blob', // Important for image/png
        });
        return response.data;
    }
};
