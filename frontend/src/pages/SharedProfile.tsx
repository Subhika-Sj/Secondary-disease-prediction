import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Activity, ShieldCheck, User, Phone, Loader, Info, AlertTriangle, Printer, PhoneForwarded } from 'lucide-react';
import { shareService, type SharedProfile } from '../services/share.service';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const SharedProfilePage = () => {
    const { token } = useParams<{ token: string }>();
    const [profile, setProfile] = useState<SharedProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            if (!token) return;
            try { setProfile(await shareService.getSharedProfile(token)); } catch (err: any) { console.error(err); setError('Failed to load profile or link has expired.'); } finally { setLoading(false); }
        };
        fetchProfile();
    }, [token]);

    if (loading) return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
            <Loader className="animate-spin text-blue-600 mb-4" size={48} />
            <p className="text-slate-500 font-medium animate-pulse">Retrieving Secure Health Profile...</p>
        </div>
    );

    if (error || !profile) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
            <Card className="max-w-md w-full border-red-100 shadow-lg">
                <CardContent className="p-10 text-center">
                    <div className="bg-red-50 text-red-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"><Info size={32} /></div>
                    <h2 className="text-2xl font-extrabold text-black mb-2">Link Expired or Invalid</h2>
                    <p className="text-slate-500 mb-8">{error}</p>
                    <Button onClick={() => window.close()} className="bg-blue-600 hover:bg-blue-700 font-bold">Request new link from patient</Button>
                </CardContent>
            </Card>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 py-12 px-6">
            <div className="max-w-4xl mx-auto">
                <header className="flex items-center gap-3 mb-10">
                    <div className="bg-blue-600 p-2.5 rounded-xl shrink-0"><ShieldCheck size={28} className="text-white" /></div>
                    <h1 className="text-2xl font-extrabold tracking-tight uppercase text-black">Trichy <span className="text-blue-600">Health</span> | Shared Profile</h1>
                </header>

                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-start gap-4">
                    <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={24} />
                    <div>
                        <h4 className="font-bold text-amber-900">Security Warning</h4>
                        <p className="text-sm font-medium text-amber-800 mt-1">This data is shared by the patient using a private link. Do not forward without consent.</p>
                    </div>
                </div>

                <Card className="border-slate-200 shadow-sm">
                    <CardContent className="p-8">
                        <div className="flex items-center gap-6 mb-10 border-b border-slate-100 pb-8">
                            <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-3xl font-extrabold uppercase">
                                {profile.full_name ? profile.full_name.split(' ').map(n => n[0]).join('').slice(0, 2) : 'U'}
                            </div>
                            <div>
                                <h2 className="text-3xl font-extrabold text-black mb-1">{profile.full_name}</h2>
                                <p className="text-slate-500 font-medium tracking-wide uppercase text-xs">Verified Medical Identity</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2"><User size={16} /> Patient Info</h3>
                                <div className="space-y-6">
                                    {[['Age & Gender', `${profile.age} Yrs, ${profile.gender}`], ['Phone', profile.phone || 'N/A']].map(([l, v]) => (
                                        <div key={l as string} className="flex justify-between items-center py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">{l}</span><span className="font-extrabold text-black capitalize">{v as string}</span></div>
                                    ))}
                                    <div className="flex justify-between items-center py-3 border-b border-slate-50">
                                        <span className="text-slate-500 font-medium">Location</span>
                                        <span className="font-extrabold text-black text-right">{profile.city || 'N/A'}<br /><span className="text-xs text-slate-400 font-normal">{profile.state} {profile.pincode}</span></span>
                                    </div>
                                </div>

                                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 mt-10 flex items-center gap-2"><Phone size={16} /> Emergency Contact</h3>
                                <div className="space-y-6">
                                    {[['Name', profile.emergency_name], ['Relation', profile.emergency_relation], ['Phone', profile.emergency_phone]].map(([l, v]) => (
                                        <div key={l as string} className="flex justify-between items-center py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">{l}</span><span className="font-extrabold text-black">{(v as string) || 'N/A'}</span></div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2"><Activity size={16} /> Medical Profile</h3>
                                <div className="space-y-6 mb-10">
                                    <div className="flex justify-between items-center py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Blood Group</span><Badge className="bg-red-50 text-red-600 border-red-200 font-extrabold">{profile.blood_group || 'Unknown'}</Badge></div>
                                    <div className="flex items-start justify-between py-3 border-b border-slate-50 gap-4"><span className="text-slate-500 font-medium shrink-0">Allergies</span><span className="font-bold text-black text-right break-words">{profile.allergies || 'None reported'}</span></div>
                                    <div className="flex items-start justify-between py-3 border-b border-slate-50 gap-4"><span className="text-slate-500 font-medium shrink-0">Conditions</span><span className="font-bold text-black text-right break-words">{profile.chronic_conditions || 'None reported'}</span></div>
                                    <div className="flex justify-between items-center py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Physiology</span><span className="font-extrabold text-black">{profile.height_cm ? `${profile.height_cm}cm` : '--'} / {profile.weight_kg ? `${profile.weight_kg}kg` : '--'}</span></div>
                                </div>

                                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">Actions</h3>
                                <div className="grid grid-cols-1 gap-3">
                                    {profile.phone && <a href={`tel:${profile.phone}`} className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"><PhoneForwarded size={20} /> Call Patient</a>}
                                    {profile.emergency_phone && <a href={`tel:${profile.emergency_phone}`} className="w-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"><PhoneForwarded size={20} /> Call Emergency</a>}
                                    <Button variant="outline" onClick={() => window.print()} className="w-full py-4 font-bold gap-2"><Printer size={20} /> Download / Print Record</Button>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="mt-8 text-center">
                    <p className="text-xs text-slate-400 font-medium">This page provides limited read-only access to the patient's selected medical data for clinical viewing.</p>
                </div>
            </div>
        </div>
    );
};

export default SharedProfilePage;
