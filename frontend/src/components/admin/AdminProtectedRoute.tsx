import React from 'react';
import { Navigate } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import AdminLayout from './AdminLayout';

const AdminProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    if (!authService.isAuthenticated()) {
        return <Navigate to="/auth/login" replace />;
    }

    if (authService.getRole() !== 'admin') {
        return <Navigate to="/dashboard" replace />;
    }

    return <AdminLayout>{children}</AdminLayout>;
};

export default AdminProtectedRoute;
