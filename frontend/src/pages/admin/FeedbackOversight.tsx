import { useEffect, useState } from 'react';
import { adminService } from '../../services/admin.service';
import { MessageSquare, CheckCircle, AlertCircle, User, Activity, Calendar, ArrowRight, TrendingUp, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const FeedbackOversight = () => {
    const [feedbacks, setFeedbacks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ total: 0, accurate: 0, corrections: 0, accuracyRate: 0 });

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const data = await adminService.getFeedbacks(100);
                setFeedbacks(data.results);
                const total = data.results.length;
                const accurate = data.results.filter((f: any) => f.is_correct).length;
                setStats({ total, accurate, corrections: total - accurate, accuracyRate: total > 0 ? (accurate / total) * 100 : 0 });
            } catch (err) { console.error('Failed to fetch feedbacks', err); } finally { setLoading(false); }
        };
        fetchData();
    }, []);

    const statCards = [
        { label: 'Total Feedbacks', value: stats.total, color: 'text-slate-400' },
        { label: 'Accurate AI', value: stats.accurate, color: 'text-green-500' },
        { label: 'Corrections', value: stats.corrections, color: 'text-red-500' },
    ];

    return (
        <div className="py-10 px-8 max-w-7xl mx-auto space-y-12">
            <div>
                <h1 className="text-4xl font-black text-black tracking-tight flex items-center gap-4">
                    <BarChart3 className="text-blue-600" size={36} /> AI Feedback Oversight
                </h1>
                <p className="text-slate-500 font-medium mt-2">Monitor clinical validations and model accuracy trends.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map(s => (
                    <Card key={s.label} className="border-slate-200 shadow-sm">
                        <CardContent className="p-8">
                            <p className={`${s.color} text-xs font-black uppercase tracking-widest mb-2`}>{s.label}</p>
                            <p className="text-4xl font-black text-black">{s.value}</p>
                        </CardContent>
                    </Card>
                ))}
                <div className="bg-blue-600 p-8 rounded-2xl text-white shadow-lg shadow-blue-200">
                    <p className="text-blue-200 text-xs font-black uppercase tracking-widest mb-2">AI Accuracy Rate</p>
                    <div className="flex items-end gap-2">
                        <p className="text-4xl font-black">{stats.accuracyRate.toFixed(1)}%</p>
                        <TrendingUp size={24} className="mb-1 text-blue-300" />
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                <h3 className="text-xl font-black text-black flex items-center gap-3">
                    <Calendar size={20} className="text-slate-400" /> Recent Validations
                </h3>
                <Card className="border-slate-200 shadow-md overflow-hidden">
                    <Table>
                        <TableHeader className="bg-slate-50/80 border-b border-slate-200">
                            <TableRow>
                                <TableHead className="px-8 h-14 font-black text-slate-400 uppercase tracking-widest text-[11px]">Doctor</TableHead>
                                <TableHead className="px-8 font-black text-slate-400 uppercase tracking-widest text-[11px]">Assessment</TableHead>
                                <TableHead className="px-8 font-black text-slate-400 uppercase tracking-widest text-[11px]">AI Result</TableHead>
                                <TableHead className="px-8 font-black text-slate-400 uppercase tracking-widest text-[11px]">Validation</TableHead>
                                <TableHead className="px-8 font-black text-slate-400 uppercase tracking-widest text-[11px]">Date</TableHead>
                                <TableHead className="px-8"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                [1, 2, 3].map(i => <TableRow key={i}><TableCell colSpan={6} className="h-20 animate-pulse bg-slate-50/50" /></TableRow>)
                            ) : feedbacks.length === 0 ? (
                                <TableRow><TableCell colSpan={6} className="px-10 py-20 text-center text-slate-400 font-bold italic">No clinical feedback has been submitted yet.</TableCell></TableRow>
                            ) : (
                                feedbacks.map((f: any) => (
                                    <TableRow key={f.id} className="hover:bg-slate-50/50 transition-colors">
                                        <TableCell className="px-8 py-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"><User size={18} /></div>
                                                <div>
                                                    <p className="font-black text-black text-sm">{f.doctor_name}</p>
                                                    <p className="text-xs text-slate-400 font-medium">{f.doctor_email}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-8 py-6">
                                            <div className="flex items-center gap-2"><Activity size={16} className="text-blue-500" /><span className="font-black text-black text-sm uppercase">{f.disease_type}</span></div>
                                        </TableCell>
                                        <TableCell className="px-8 py-6">
                                            <Badge variant="outline" className="text-[10px] font-black uppercase tracking-wider border-slate-200 text-slate-600">Level {f.ai_level || 'N/A'}</Badge>
                                        </TableCell>
                                        <TableCell className="px-8 py-6">
                                            {f.is_correct ? (
                                                <div className="flex items-center gap-1.5 text-green-600 font-black text-sm"><CheckCircle size={16} /> Accurate</div>
                                            ) : (
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-1.5 text-red-500 font-black text-sm"><AlertCircle size={16} /> Incorrect</div>
                                                    {f.correct_label && <Badge className="bg-red-50 text-red-600 border-red-200 text-[10px] font-bold w-fit">Correction: {f.correct_label}</Badge>}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="px-8 py-6 text-sm font-bold text-slate-400">{new Date(f.created_at).toLocaleDateString()}</TableCell>
                                        <TableCell className="px-8 py-6">
                                            <Link to={`/records/${f.prediction_id}`} className="w-10 h-10 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-100 transition-all hover:shadow-lg">
                                                <ArrowRight size={18} />
                                            </Link>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </Card>
            </div>

            <div className="bg-slate-900 rounded-3xl p-10 text-white flex flex-col md:flex-row items-center gap-10">
                <div className="w-20 h-20 rounded-3xl bg-blue-500/20 flex items-center justify-center text-blue-400 shrink-0"><MessageSquare size={36} /></div>
                <div>
                    <h4 className="text-xl font-black mb-2">Clinical Feedback Loop</h4>
                    <p className="text-slate-400 font-medium leading-relaxed max-w-2xl">
                        This oversight dashboard tracks how often the AI's assessments align with clinical judgement.
                        Validations marked as <span className="text-red-400 font-bold">Incorrect</span> are prioritized for the next model fine-tuning cycle.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default FeedbackOversight;
