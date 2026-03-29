import React from 'react';
import { Navigate } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import Layout from '../Layout';

const DoctorProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    if (!authService.isAuthenticated()) {
        return <Navigate to="/auth/login" replace />;
    }

    const role = authService.getRole();
    if (role !== 'doctor' && role !== 'admin') {
        return <Navigate to="/dashboard" replace />;
    }

    return <Layout>{children}</Layout>;
};

export default DoctorProtectedRoute;
