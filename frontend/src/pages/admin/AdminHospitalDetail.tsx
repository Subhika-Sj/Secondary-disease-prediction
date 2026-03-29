import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminService } from '../../services/admin.service';
import { ArrowLeft, Users, Building } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const AdminHospitalDetail = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [linkedPatients, setLinkedPatients] = useState<any[]>([]);
    const [hospitalInfo, setHospitalInfo] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchDetail = async () => {
            if (!id) return;
            try {
                const patientsData = await adminService.getHospitalPatients(parseInt(id));
                if (Array.isArray(patientsData)) { setLinkedPatients(patientsData); }
                else if (patientsData.results) { setLinkedPatients(patientsData.results); setHospitalInfo(patientsData.hospital || null); }
            } catch (err: any) { setError(err.response?.data?.message || 'Failed to load hospital details'); } finally { setLoading(false); }
        };
        fetchDetail();
    }, [id]);

    if (loading) return <div className="flex items-center justify-center p-20 text-slate-500 font-bold">Loading hospital data...</div>;
    if (error) return <div className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg font-medium m-8">{error}</div>;

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <header className="mb-12">
                <Button variant="ghost" onClick={() => navigate('/admin/hospitals')} className="text-blue-600 font-bold mb-6 gap-2"><ArrowLeft size={16} /> Back to Hospitals</Button>
                <div className="flex items-center gap-3 mb-2"><Building size={32} className="text-black" /><h1 className="text-4xl font-extrabold text-black">Hospital Details</h1></div>
                {hospitalInfo && <p className="text-lg font-bold text-slate-700">{hospitalInfo.name} - {hospitalInfo.city}</p>}
                <p className="text-slate-500 font-medium">Patients with records attached to this facility</p>
            </header>

            <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-8">
                    <h3 className="flex items-center gap-3 text-2xl font-bold text-black mb-6"><Users size={24} className="text-blue-600" /> Linked Patients ({linkedPatients.length})</h3>
                    {linkedPatients.length === 0 ? (
                        <Card className="bg-slate-50 border-2 border-dashed border-slate-200">
                            <CardContent className="p-12 text-center text-slate-500 font-medium">No patients linked to this hospital yet.</CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {linkedPatients.map((patient: any) => (
                                <div key={patient.id || patient.user_id} className="bg-slate-50 border border-slate-200 p-6 rounded-2xl cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group" onClick={() => navigate(`/admin/patients/${patient.id || patient.user_id}`)}>
                                    <h4 className="font-bold text-black text-lg mb-1">{patient.full_name || patient.name || 'Unknown User'}</h4>
                                    <p className="text-sm text-slate-500 font-medium mb-4">{patient.email}</p>
                                    <p className="text-sm font-bold text-blue-600 group-hover:translate-x-1 transition-transform">View Profile & History &rarr;</p>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default AdminHospitalDetail;
