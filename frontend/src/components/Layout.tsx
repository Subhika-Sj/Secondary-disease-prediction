import React from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

const Layout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: '#fff' }}>
            {/* Sidebar - natural flex child, not fixed */}
            <Sidebar />

            {/* Main content area */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
                <TopBar />
                <main style={{ flex: 1, overflowX: 'hidden', overflowY: 'auto', background: '#f8fafc' }}>
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;
