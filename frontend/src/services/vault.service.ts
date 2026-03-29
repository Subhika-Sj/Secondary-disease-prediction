import api from './api';

export interface CustomField {
    id?: number;
    field_key: string;
    field_label: string;
    field_type: string;
    field_value: string;
}

export interface Document {
    id: number;
    user_id: number;
    category: string;
    file_name: string;
    file_path: string;
    mime_type: string;
    created_at: string;
}

export const vaultService = {
    addCustomField: async (data: Omit<CustomField, 'id'>) => {
        const payload = {
            key: data.field_key,
            label: data.field_label,
            type: data.field_type,
            value: data.field_value
        };
        const response = await api.post('/api/vault/custom-field', payload);
        return response.data;
    },

    getCustomFields: async (): Promise<CustomField[]> => {
        const response = await api.get('/api/vault/custom-fields');
        return response.data;
    },

    uploadDocument: async (file: File, category: string) => {
        const formData = new FormData();
        formData.append('file', file);

        // api uses application/json by default, but axios usually overrides if FormData is passed.
        // However, explicitly setting it might be safer or omitting it lets browser set boundaries.
        const response = await api.post(`/api/vault/upload?category=${category}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    getDocuments: async (): Promise<Document[]> => {
        const response = await api.get('/api/vault/documents');
        return response.data;
    },

    downloadDocument: async (docId: number) => {
        const response = await api.get(`/api/vault/documents/${docId}`, {
            responseType: 'blob', // Important: tell axios we expect binary data
        });
        return response.data;
    }
};
