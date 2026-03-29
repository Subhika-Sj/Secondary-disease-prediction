import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { PatientDetail } from '../../services/admin.service';
import { adminService } from '../../services/admin.service';
import { ArrowLeft, User, Activity, Calendar, Download } from 'lucide-react';
import api from '../../services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const AdminPatientDetail = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [detail, setDetail] = useState<PatientDetail | null>(null);
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchDetail = async () => {
            if (!id) return;
            try {
                const [infoData, historyData] = await Promise.all([adminService.getPatient(parseInt(id)), adminService.getPatientHistory(parseInt(id))]);
                setDetail(infoData);
                setHistory(historyData.results || []);
            } catch (err: any) { setError(err.response?.data?.message || 'Failed to load patient details'); } finally { setLoading(false); }
        };
        fetchDetail();
    }, [id]);

    const handleDownloadPdf = async (recordId: number) => {
        try {
            const res = await api.get(`/api/records/${recordId}/pdf`, { responseType: 'blob' });
            const blob = new Blob([res.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = `report_${recordId}.pdf`; a.click();
            window.URL.revokeObjectURL(url);
        } catch { alert('Failed to download PDF'); }
    };

    if (loading) return <div className="flex items-center justify-center p-20 text-slate-500 font-bold">Loading patient details...</div>;
    if (error) return <div className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg font-medium m-8">{error}</div>;
    if (!detail) return null;

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <header className="mb-12">
                <Button variant="ghost" onClick={() => navigate('/admin/patients')} className="text-blue-600 font-bold mb-6 gap-2"><ArrowLeft size={16} /> Back to Patients</Button>
                <h1 className="text-4xl font-extrabold text-black mb-2">User: {detail.user.full_name}</h1>
                <p className="text-slate-500 font-medium">{detail.user.email}</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <Card className="border-slate-200 shadow-sm h-fit">
                    <CardContent className="p-8">
                        <h3 className="flex items-center gap-3 text-2xl font-bold text-black mb-6"><User size={24} className="text-blue-600" /> Profile Info</h3>
                        {detail.profile && Object.keys(detail.profile).length > 0 ? (
                            <div className="space-y-4">
                                {[
                                    { label: 'Age', value: detail.profile.age || 'N/A' },
                                    { label: 'Gender', value: detail.profile.gender || 'N/A' },
                                    { label: 'Blood Group', value: detail.profile.blood_group || 'N/A' },
                                    { label: 'Location', value: detail.profile.city || 'N/A' },
                                ].map(item => (
                                    <div key={item.label} className="flex justify-between items-center py-3 border-b border-slate-100">
                                        <span className="text-slate-500 font-bold text-sm uppercase">{item.label}</span>
                                        <span className="font-extrabold text-black">{item.value}</span>
                                    </div>
                                ))}
                                <div className="py-3 border-b border-slate-100">
                                    <p className="text-slate-500 font-bold text-sm uppercase mb-2">Interested Modules</p>
                                    <div className="flex flex-wrap gap-2">
                                        {detail.profile.interested_modules?.map((m: string) => (
                                            <Badge key={m} className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-bold capitalize">{m}</Badge>
                                        )) || 'None'}
                                    </div>
                                </div>
                                <div className="py-3">
                                    <p className="text-slate-500 font-bold text-sm uppercase mb-1">Emergency Contact</p>
                                    <span className="font-extrabold text-black">{detail.profile.emergency_name ? `${detail.profile.emergency_name} (${detail.profile.emergency_phone})` : 'N/A'}</span>
                                </div>
                            </div>
                        ) : (
                            <p className="text-slate-500 font-medium">No profile generated.</p>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2 border-slate-200 shadow-sm">
                    <CardContent className="p-8">
                        <h3 className="flex items-center gap-3 text-2xl font-bold text-black mb-6"><Activity size={24} className="text-blue-600" /> History</h3>
                        {history.length === 0 ? (
                            <Card className="bg-slate-50 border-2 border-dashed border-slate-200">
                                <CardContent className="p-8 text-center text-slate-500 font-medium">No predictions found for this user.</CardContent>
                            </Card>
                        ) : (
                            <div className="space-y-4">
                                {history.map(record => (
                                    <div key={record.id} className="p-6 bg-slate-50 border border-slate-200 rounded-2xl flex justify-between items-center">
                                        <div>
                                            <h4 className="font-extrabold text-xl capitalize text-black mb-1">{record.disease_type} Prediction</h4>
                                            <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
                                                <Calendar size={14} /> {record.created_at ? new Date(record.created_at).toLocaleString() : 'Date unknown'}
                                            </p>
                                        </div>
                                        <Button variant="outline" onClick={() => handleDownloadPdf(record.id)} className="gap-2 font-bold border-slate-200"><Download size={16} /> Download</Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default AdminPatientDetail;
