import { useState, useEffect } from 'react';
import type { AdminDashboardStats } from '../../services/admin.service';
import { adminService } from '../../services/admin.service';
import { Users, Activity, Building2, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const AdminDashboard = () => {
    const [stats, setStats] = useState<AdminDashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchStats = async () => {
            try { const data = await adminService.getDashboard(); setStats(data); } catch (err: any) { setError(err.response?.data?.message || 'Failed to load admin dashboard stats'); } finally { setLoading(false); }
        };
        fetchStats();
    }, []);

    if (loading) return <div className="flex items-center justify-center p-20 text-slate-500 font-bold">Loading dashboard...</div>;
    if (error) return <div className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg font-medium m-8">{error}</div>;
    if (!stats) return null;

    const statCards = [
        { label: 'Total Users', value: stats.total_users, icon: <Users size={24} />, color: 'bg-blue-50 text-blue-600' },
        { label: 'Total Predictions', value: stats.total_predictions, icon: <Activity size={24} />, color: 'bg-green-50 text-green-600' },
        { label: 'Verified Hospitals', value: stats.total_hospitals, icon: <Building2 size={24} />, color: 'bg-purple-50 text-purple-600' },
        { label: 'Pending Requests', value: stats.unverified_hospital_entries, icon: <AlertCircle size={24} />, color: 'bg-amber-50 text-amber-500', highlight: stats.unverified_hospital_entries > 0 },
    ];

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <header className="flex flex-col md:flex-row items-start justify-between gap-6 mb-12">
                <div>
                    <h1 className="text-4xl font-extrabold text-black mb-2">Admin Dashboard</h1>
                    <p className="text-slate-500 font-medium">System Overview & Statistics</p>
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                {statCards.map(s => (
                    <Card key={s.label} className={`shadow-sm hover:shadow-md transition-shadow ${s.highlight ? 'border-orange-400' : 'border-slate-200'}`}>
                        <CardContent className="p-7">
                            <div className="flex items-center gap-4 mb-5">
                                <div className={`p-3 rounded-xl ${s.color}`}>{s.icon}</div>
                                <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">{s.label}</p>
                            </div>
                            <h2 className="text-4xl font-bold text-black">{s.value}</h2>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-8">
                    <h3 className="text-2xl font-bold text-black mb-6">Quick Actions</h3>
                    <div className="flex gap-4 flex-wrap">
                        <Button className="bg-blue-600 hover:bg-blue-700 font-bold" onClick={() => window.location.href = '/admin/hospital-requests'}>Review Hospital Requests</Button>
                        <Button className="bg-blue-600 hover:bg-blue-700 font-bold" onClick={() => window.location.href = '/admin/doctors'}>Manage Doctors</Button>
                        <Button className="bg-slate-900 hover:bg-slate-800 font-bold" onClick={() => window.location.href = '/admin/feedback'}>AI Feedback Oversight</Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default AdminDashboard;
