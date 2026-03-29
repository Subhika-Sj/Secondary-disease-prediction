import React from 'react';
import AdminSidebar from './AdminSidebar';
import TopBar from '../TopBar'; // Reusing TopBar for now, we could make an AdminTopBar if needed

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: '#fff' }}>
            {/* Sidebar for admin */}
            <AdminSidebar />

            {/* Main content area */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
                <TopBar />
                <main style={{ flex: 1, overflowX: 'hidden', overflowY: 'auto', background: '#f8fafc', padding: '24px' }}>
                    {children}
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
