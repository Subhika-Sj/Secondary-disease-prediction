import api from './api';

export const predictionService = {
    async predictUnified(data: any) {
        const response = await api.post('/api/predict', data);
        return response.data;
    },

    async predictDiabetes(data: any) {
        const response = await api.post('/api/predict/diabetes', data);
        return response.data;
    },

    async predictHeart(data: any) {
        const response = await api.post('/api/predict/heart', data);
        return response.data;
    },

    async predictStroke(data: any) {
        const response = await api.post('/api/predict/stroke', data);
        return response.data;
    },

    async predictParkinson(data: any) {
        const response = await api.post('/api/predict/parkinson', data);
        return response.data;
    },

    async getRecordDetails(recordId: number | string) {
        const response = await api.get(`/api/records/${recordId}`);
        return response.data;
    },

    async getHistory(limit = 10, diseaseType?: string) {
        let url = `/api/history?limit=${limit}`;
        if (diseaseType) {
            url += `&disease_type=${diseaseType}`;
        }
        const response = await api.get(url);
        return response.data;
    },

    async getNearbyHospitals(city: string, radius = 5000) {
        const response = await api.get(`/api/hospitals/nearby?city=${city}&radius=${radius}`);
        return response.data;
    },

    async attachHospital(recordId: number, hospitalData: any) {
        const response = await api.post(`/api/records/${recordId}/hospital`, hospitalData);
        return response.data;
    },

    async downloadPDF(recordId: number) {
        const response = await api.get(`/api/records/${recordId}/pdf`, {
            responseType: 'blob',
        });

        const blob = new Blob([response.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `trichy_report_${recordId}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);
    },

    async submitFeedback(recordId: number, feedback: { is_correct: boolean; correct_label?: string; comments?: string }) {
        const response = await api.post(`/api/records/${recordId}/feedback`, feedback);
        return response.data;
    }
};
