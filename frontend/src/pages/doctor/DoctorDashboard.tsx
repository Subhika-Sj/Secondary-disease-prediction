import { useEffect, useState } from 'react';
import { doctorService } from '../../services/doctor.service';
import type { DoctorStats, PendingRecord } from '../../services/doctor.service';
import { Activity, CheckCircle, Clock, ArrowRight, TrendingUp, User, Search, Stethoscope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const DoctorDashboard = () => {
    const [stats, setStats] = useState<DoctorStats | null>(null);
    const [pending, setPending] = useState<PendingRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try { setLoading(true); const [s, p] = await Promise.all([doctorService.getDashboard(), doctorService.getPendingRecords(10)]); setStats(s); setPending(p.results); } catch (err) { console.error(err); } finally { setLoading(false); }
        };
        fetchData();
    }, []);

    const filteredPending = pending.filter(p => p.patient_name.toLowerCase().includes(search.toLowerCase()) || p.patient_email.toLowerCase().includes(search.toLowerCase()));

    if (loading && !stats) return <div className="p-10 text-center font-bold text-slate-400">Initializing clinical workspace...</div>;

    return (
        <div className="py-10 px-8 max-w-7xl mx-auto space-y-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div>
                    <h1 className="text-4xl font-black text-black tracking-tight flex items-center gap-4"><Stethoscope className="text-blue-600" size={36} /> Clinician Workspace</h1>
                    <p className="text-slate-500 font-medium mt-2">Evaluate AI diagnostic predictions and provide clinical guidance.</p>
                </div>
                {stats && (
                    <div className="flex items-center gap-6">
                        <div className="text-right">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Your Validation Rate</p>
                            <p className="text-2xl font-black text-blue-600">{stats.total_validations > 0 ? ((stats.accurate_count / stats.total_validations) * 100).toFixed(0) : '0'}%</p>
                        </div>
                        <div className="w-16 h-16 rounded-3xl bg-blue-600 flex items-center justify-center text-white shadow-xl shadow-blue-100"><TrendingUp size={28} /></div>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-slate-200 shadow-sm"><CardContent className="p-8"><p className="text-slate-400 text-xs font-black uppercase tracking-widest mb-2">Total Validations</p><p className="text-4xl font-black text-black">{stats?.total_validations || 0}</p></CardContent></Card>
                <Card className="border-slate-200 shadow-sm"><CardContent className="p-8"><p className="text-green-500 text-xs font-black uppercase tracking-widest mb-2">Accurate Assessments</p><p className="text-4xl font-black text-black">{stats?.accurate_count || 0}</p></CardContent></Card>
                <Card className="bg-blue-50 border-blue-100"><CardContent className="p-8"><p className="text-blue-600 text-xs font-black uppercase tracking-widest mb-2">Role Status</p><p className="text-2xl font-black text-blue-900 flex items-center gap-2"><CheckCircle size={24} /> Verified Clinician</p></CardContent></Card>
            </div>

            <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <h2 className="text-2xl font-black text-black flex items-center gap-3"><Clock className="text-orange-500" size={24} /> Pending Validations</h2>
                    <div className="relative w-full md:w-80">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <Input placeholder="Find patient..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-12 h-11 bg-slate-50 border-slate-200" />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredPending.length === 0 ? (
                        <Card className="col-span-full border-2 border-dashed border-slate-200 bg-slate-50">
                            <CardContent className="py-20 text-center text-slate-400 font-bold italic">No pending predictions require validation.</CardContent>
                        </Card>
                    ) : (
                        filteredPending.map((item) => (
                            <Card key={item.id} className="shadow-md hover:shadow-xl transition-all group border-slate-100">
                                <CardContent className="p-8 flex items-start gap-6">
                                    <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-all shrink-0"><Activity size={32} /></div>
                                    <div className="flex-grow min-w-0">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{new Date(item.created_at).toLocaleDateString()}</span>
                                            <Badge className="bg-blue-50 text-blue-600 border-blue-200 text-[10px] font-black uppercase tracking-wider">{item.disease_type}</Badge>
                                        </div>
                                        <h3 className="text-xl font-black text-black truncate mb-1">{item.patient_name}</h3>
                                        <p className="text-sm text-slate-500 font-medium mb-6 flex items-center gap-1.5"><User size={14} /> {item.patient_email}</p>
                                        <Link to={`/records/${item.id}`}>
                                            <Button className="w-full bg-slate-900 hover:bg-black font-black gap-3">Start Validation <ArrowRight size={18} /></Button>
                                        </Link>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            </div>

            {stats && stats.recent_validations && stats.recent_validations.length > 0 && (
                <div className="space-y-6">
                    <h2 className="text-2xl font-black text-black flex items-center gap-3"><CheckCircle size={24} className="text-emerald-500" /> Recent Activity</h2>
                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                        <Table>
                            <TableHeader className="bg-slate-50/50">
                                <TableRow>
                                    <TableHead className="px-8 h-14 text-[10px] font-black uppercase tracking-widest text-slate-400">Patient / Category</TableHead>
                                    <TableHead className="px-8 text-[10px] font-black uppercase tracking-widest text-slate-400">Assessment</TableHead>
                                    <TableHead className="px-8 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</TableHead>
                                    <TableHead className="px-8 text-right"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {stats.recent_validations.map((v) => (
                                    <TableRow key={v.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <TableCell className="px-8 py-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors"><Activity size={20} /></div>
                                                <div>
                                                    <p className="font-bold text-slate-900">ID: {v.prediction_id}</p>
                                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{v.disease_type}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-8 py-6"><Badge className={`text-[10px] font-black uppercase tracking-wider ${v.is_correct ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-rose-50 text-rose-600 border-rose-200'}`}>{v.is_correct ? 'Verified Correct' : 'Corrected'}</Badge></TableCell>
                                        <TableCell className="px-8 py-6"><div className="flex items-center gap-1.5 text-blue-600 font-black text-[10px] uppercase tracking-widest"><CheckCircle size={14} /> Verified Mark</div></TableCell>
                                        <TableCell className="px-8 py-6 text-right"><Link to={`/records/${v.prediction_id}`} className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900 text-white hover:bg-black transition-all"><ArrowRight size={18} /></Link></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                </div>
            )}

            <div className="bg-slate-50 rounded-3xl p-10 flex flex-col md:flex-row items-center gap-10">
                <div className="w-20 h-20 rounded-3xl bg-white border border-slate-200 flex items-center justify-center text-blue-600 shrink-0 shadow-sm"><Stethoscope size={36} /></div>
                <div>
                    <h4 className="text-xl font-black mb-2">Clinical Responsibility</h4>
                    <p className="text-slate-500 font-medium leading-relaxed max-w-2xl">As a verified clinician, your feedback directly influences the AI's future training data. Please ensure all corrections include specific labels and comments where appropriate.</p>
                </div>
            </div>
        </div>
    );
};

export default DoctorDashboard;
