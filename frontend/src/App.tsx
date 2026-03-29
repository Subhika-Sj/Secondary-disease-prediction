import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/Landing';
import LoginPage from './pages/Login';
import SignupPage from './pages/Signup';
import OnboardingPage from './pages/Onboarding';
import DashboardPage from './pages/Dashboard';
import PredictionPage from './pages/Prediction';
import ResultsPage from './pages/Results';
import HospitalsPage from './pages/Hospitals';
import RecordsPage from './pages/Records';
import ProfilePage from './pages/Profile';
import SharedProfilePage from './pages/SharedProfile';
import RecordDetails from './pages/RecordDetails';
import { authService } from './services/auth.service';

import Layout from './components/Layout';
import AdminProtectedRoute from './components/admin/AdminProtectedRoute';
import DoctorProtectedRoute from './components/auth/DoctorProtectedRoute';

import AdminDashboard from './pages/admin/AdminDashboard';
import PatientsList from './pages/admin/PatientsList';
import PatientDetail from './pages/admin/PatientDetail';
import AdminHospitalsList from './pages/admin/AdminHospitalsList';
import AdminHospitalDetail from './pages/admin/AdminHospitalDetail';
import AdminHospitalRequests from './pages/admin/AdminHospitalRequests';
import DoctorsList from './pages/admin/DoctorsList';
import FeedbackOversight from './pages/admin/FeedbackOversight';
import DoctorDashboard from './pages/doctor/DoctorDashboard';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/auth/login" replace />;
  }
  return <Layout>{children}</Layout>;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/signup" element={<SignupPage />} />

        {/* Protected Routes */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/predict"
          element={
            <ProtectedRoute>
              <PredictionPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/results"
          element={
            <ProtectedRoute>
              <ResultsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hospitals"
          element={
            <ProtectedRoute>
              <HospitalsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/records"
          element={
            <ProtectedRoute>
              <RecordsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/records/:id"
          element={
            <ProtectedRoute>
              <RecordDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route path="/share/:token" element={<SharedProfilePage />} />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <AdminProtectedRoute>
              <AdminDashboard />
            </AdminProtectedRoute>
          }
        />
        <Route
          path="/admin/patients"
          element={
            <AdminProtectedRoute>
              <PatientsList />
            </AdminProtectedRoute>
          }
        />
        <Route
          path="/admin/patients/:id"
          element={
            <AdminProtectedRoute>
              <PatientDetail />
            </AdminProtectedRoute>
          }
        />
        <Route
          path="/admin/hospitals"
          element={
            <AdminProtectedRoute>
              <AdminHospitalsList />
            </AdminProtectedRoute>
          }
        />
        <Route
          path="/admin/hospitals/:id"
          element={
            <AdminProtectedRoute>
              <AdminHospitalDetail />
            </AdminProtectedRoute>
          }
        />
        <Route
          path="/admin/hospital-requests"
          element={
            <AdminProtectedRoute>
              <AdminHospitalRequests />
            </AdminProtectedRoute>
          }
        />
        <Route
          path="/admin/doctors"
          element={
            <AdminProtectedRoute>
              <DoctorsList />
            </AdminProtectedRoute>
          }
        />
        <Route
          path="/admin/feedback"
          element={
            <AdminProtectedRoute>
              <FeedbackOversight />
            </AdminProtectedRoute>
          }
        />

        {/* Doctor Routes */}
        <Route
          path="/doctor/dashboard"
          element={
            <DoctorProtectedRoute>
              <DoctorDashboard />
            </DoctorProtectedRoute>
          }
        />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
