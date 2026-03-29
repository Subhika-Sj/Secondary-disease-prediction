import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/admin.service';
import type { PatientListItem } from '../../services/admin.service';
import { Users, Search, Plus, UserPlus, Mail, Calendar, X, Shield, CheckCircle, XCircle, MessageSquare, Activity, Loader } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

const DoctorsList = () => {
    const [doctors, setDoctors] = useState<PatientListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({ full_name: '', email: '', password: '' });
    const [submitting, setSubmitting] = useState(false);

    // Activity modal state
    const [activityDoctor, setActivityDoctor] = useState<PatientListItem | null>(null);
    const [activityData, setActivityData] = useState<any>(null);
    const [activityLoading, setActivityLoading] = useState(false);

    const fetchDoctors = async () => {
        try { setLoading(true); const data = await adminService.getDoctors(50, search); setDoctors(data.results); } catch (err) { console.error('Failed to fetch doctors', err); } finally { setLoading(false); }
    };

    useEffect(() => { fetchDoctors(); }, [search]);

    const handleCreateDoctor = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            await adminService.createDoctor(formData);
            setIsModalOpen(false);
            setFormData({ full_name: '', email: '', password: '' });
            fetchDoctors();
            alert('Doctor account created successfully.');
        } catch (err) { console.error('Failed to create doctor', err); alert('Failed to create doctor account.'); } finally { setSubmitting(false); }
    };

    const handleViewActivity = async (doctor: PatientListItem) => {
        setActivityDoctor(doctor);
        setActivityLoading(true);
        setActivityData(null);
        try {
            const data = await adminService.getDoctorActivity(doctor.id);
            setActivityData(data);
        } catch (err) {
            console.error('Failed to fetch doctor activity', err);
        } finally {
            setActivityLoading(false);
        }
    };

    const closeActivityModal = () => {
        setActivityDoctor(null);
        setActivityData(null);
    };

    return (
        <div className="py-10 px-8 max-w-7xl mx-auto space-y-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-black tracking-tight flex items-center gap-4">
                        <Shield className="text-blue-600" size={36} /> Doctor Management
                    </h1>
                    <p className="text-slate-500 font-medium mt-2">Manage clinical staff and medical personnel.</p>
                </div>
                <Button onClick={() => setIsModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 font-bold gap-2 h-12 px-8 shadow-lg shadow-blue-200">
                    <Plus size={20} /> Add New Doctor
                </Button>
            </div>

            <div className="relative max-w-xl">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <Input placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-12 h-14 bg-white border-slate-200 shadow-sm text-base" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    [1, 2, 3].map(i => <div key={i} className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm animate-pulse h-48" />)
                ) : doctors.length === 0 ? (
                    <Card className="col-span-full border-2 border-dashed border-slate-200 bg-slate-50">
                        <CardContent className="py-20 text-center">
                            <Users className="mx-auto text-slate-300 mb-4" size={48} />
                            <p className="text-slate-500 font-bold">No doctors found matching your criteria.</p>
                        </CardContent>
                    </Card>
                ) : (
                    doctors.map((doctor) => (
                        <Card key={doctor.id} className="shadow-md hover:shadow-xl transition-all group border-slate-100">
                            <CardContent className="p-8">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                        <UserPlus size={28} />
                                    </div>
                                    <Badge className="bg-blue-50 text-blue-600 border-blue-200 font-black text-[10px] uppercase tracking-widest">Verified</Badge>
                                </div>
                                <h3 className="text-xl font-black text-black mb-1">{doctor.full_name}</h3>
                                <div className="flex items-center gap-2 text-slate-500 text-sm mb-4"><Mail size={14} /> {doctor.email}</div>
                                <div className="pt-4 border-t border-slate-50 flex items-center justify-between text-slate-400">
                                    <span className="flex items-center gap-1.5 text-xs font-bold"><Calendar size={14} /> Joined {doctor.created_at ? new Date(doctor.created_at).toLocaleDateString() : 'N/A'}</span>
                                    <button
                                        onClick={() => handleViewActivity(doctor)}
                                        className="text-blue-600 font-extrabold text-sm hover:underline flex items-center gap-1"
                                    >
                                        <Activity size={14} /> View Activity
                                    </button>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            {/* Add Doctor Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
                    <Card className="w-full max-w-lg shadow-2xl">
                        <div className="px-10 py-8 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="text-2xl font-black text-black">Create Doctor Account</h2>
                            <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:bg-slate-200"><X size={24} /></Button>
                        </div>
                        <CardContent className="p-10">
                            <form onSubmit={handleCreateDoctor} className="space-y-6">
                                <div className="space-y-2">
                                    <Label className="font-black text-slate-500 uppercase tracking-widest text-xs">Full Name</Label>
                                    <Input required value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="h-12 bg-slate-50 border-slate-200" placeholder="Dr. John Smith" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-black text-slate-500 uppercase tracking-widest text-xs">Email Address</Label>
                                    <Input required type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="h-12 bg-slate-50 border-slate-200" placeholder="doctor@trichy.health" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-black text-slate-500 uppercase tracking-widest text-xs">Initial Password</Label>
                                    <Input required type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="h-12 bg-slate-50 border-slate-200" placeholder="••••••••" />
                                </div>
                                <Button disabled={submitting} type="submit" className="w-full h-14 bg-blue-600 hover:bg-blue-700 font-black text-lg shadow-xl shadow-blue-200">
                                    {submitting ? 'Creating...' : 'Register Clinical Staff'}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Doctor Activity Modal */}
            {activityDoctor && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
                    <Card className="w-full max-w-3xl shadow-2xl max-h-[90vh] flex flex-col">
                        {/* Header */}
                        <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
                            <div>
                                <h2 className="text-2xl font-black text-black">Doctor Activity Report</h2>
                                <p className="text-slate-500 text-sm font-medium mt-1">{activityDoctor.full_name} — {activityDoctor.email}</p>
                            </div>
                            <Button variant="ghost" size="sm" onClick={closeActivityModal} className="text-slate-500 hover:bg-slate-200"><X size={24} /></Button>
                        </div>

                        {/* Body */}
                        <div className="overflow-y-auto flex-1">
                            <CardContent className="p-8">
                                {activityLoading ? (
                                    <div className="py-20 text-center">
                                        <Loader className="animate-spin mx-auto text-blue-600 mb-4" size={32} />
                                        <p className="text-slate-500 font-medium">Loading activity...</p>
                                    </div>
                                ) : !activityData ? (
                                    <div className="py-20 text-center">
                                        <XCircle className="mx-auto text-red-300 mb-4" size={48} />
                                        <p className="text-slate-500 font-bold">Failed to load activity data.</p>
                                    </div>
                                ) : activityData.feedbacks.length === 0 ? (
                                    <div className="py-20 text-center">
                                        <MessageSquare className="mx-auto text-slate-300 mb-4" size={48} />
                                        <p className="text-slate-500 font-bold">No feedback submitted yet.</p>
                                        <p className="text-slate-400 text-sm mt-1">This doctor hasn't reviewed any predictions.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-8">
                                        {/* Summary Stats */}
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            <Card className="bg-blue-50 border-blue-100">
                                                <CardContent className="p-5 text-center">
                                                    <p className="text-3xl font-black text-blue-700">{activityData.summary.total_reviews}</p>
                                                    <p className="text-xs font-bold text-blue-500 uppercase tracking-widest mt-1">Total Reviews</p>
                                                </CardContent>
                                            </Card>
                                            <Card className="bg-green-50 border-green-100">
                                                <CardContent className="p-5 text-center">
                                                    <p className="text-3xl font-black text-green-700">{activityData.summary.agreed_with_ai}</p>
                                                    <p className="text-xs font-bold text-green-500 uppercase tracking-widest mt-1">Agreed with AI</p>
                                                </CardContent>
                                            </Card>
                                            <Card className="bg-red-50 border-red-100">
                                                <CardContent className="p-5 text-center">
                                                    <p className="text-3xl font-black text-red-700">{activityData.summary.disagreed_with_ai}</p>
                                                    <p className="text-xs font-bold text-red-500 uppercase tracking-widest mt-1">Disagreed</p>
                                                </CardContent>
                                            </Card>
                                            <Card className="bg-slate-50 border-slate-200">
                                                <CardContent className="p-5 text-center">
                                                    <p className="text-3xl font-black text-slate-800">{activityData.summary.agreement_rate}%</p>
                                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Agreement Rate</p>
                                                </CardContent>
                                            </Card>
                                        </div>

                                        {/* Feedback List */}
                                        <div>
                                            <h3 className="text-lg font-black text-black mb-4 flex items-center gap-2">
                                                <MessageSquare size={20} className="text-blue-600" />
                                                Feedback History
                                            </h3>
                                            <div className="space-y-4">
                                                {activityData.feedbacks.map((fb: any) => (
                                                    <Card key={fb.feedback_id} className="border-slate-100 hover:border-slate-200 transition-all">
                                                        <CardContent className="p-6">
                                                            <div className="flex items-start justify-between gap-4 mb-4">
                                                                <div className="flex items-center gap-3">
                                                                    {fb.is_correct ? (
                                                                        <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
                                                                            <CheckCircle className="text-green-600" size={22} />
                                                                        </div>
                                                                    ) : (
                                                                        <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                                                                            <XCircle className="text-red-600" size={22} />
                                                                        </div>
                                                                    )}
                                                                    <div>
                                                                        <p className="font-bold text-black">
                                                                            {fb.is_correct ? 'Agreed with AI' : 'Disagreed with AI'}
                                                                        </p>
                                                                        <p className="text-xs text-slate-400 font-medium">
                                                                            Record #{fb.prediction_id}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <div className="text-right">
                                                                    <Badge className={`${fb.disease_type === 'heart' ? 'bg-red-50 text-red-600 border-red-200' : fb.disease_type === 'diabetes' ? 'bg-blue-50 text-blue-600 border-blue-200' : fb.disease_type === 'stroke' ? 'bg-indigo-50 text-indigo-600 border-indigo-200' : 'bg-slate-50 text-slate-600 border-slate-200'} font-bold text-xs uppercase`}>
                                                                        {fb.disease_type || 'Unknown'}
                                                                    </Badge>
                                                                    <p className="text-[11px] text-slate-400 mt-1.5 font-semibold">
                                                                        {fb.feedback_date ? new Date(fb.feedback_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            {/* Details Grid */}
                                                            <div className="grid grid-cols-2 gap-3 text-sm">
                                                                <div className="bg-slate-50 rounded-lg p-3">
                                                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Patient</p>
                                                                    <p className="font-bold text-slate-700 truncate">{fb.patient_name || 'N/A'}</p>
                                                                </div>
                                                                {!fb.is_correct && fb.correct_label && (
                                                                    <div className="bg-red-50 rounded-lg p-3">
                                                                        <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest mb-0.5">Corrected To</p>
                                                                        <p className="font-bold text-red-700">{fb.correct_label}</p>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {fb.comments && (
                                                                <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
                                                                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Doctor's Comments</p>
                                                                    <p className="text-sm text-blue-800 font-medium leading-relaxed">{fb.comments}</p>
                                                                </div>
                                                            )}
                                                        </CardContent>
                                                    </Card>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
};

export default DoctorsList;
