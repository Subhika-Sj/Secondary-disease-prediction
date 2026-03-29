import { useState, useEffect } from 'react';
import {
    ShieldCheck, Download, Loader, User, Mail, MessageSquare, Save, Edit3
} from 'lucide-react';
import { passportService } from '../services/passport.service';
import { profileService } from '../services/profile.service';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

const ProfilePage = () => {
    const [loading, setLoading] = useState(false);
    const [coreInfo, setCoreInfo] = useState<any>(null);
    const [isEditingCore, setIsEditingCore] = useState(false);
    const [coreFormData, setCoreFormData] = useState({
        full_name: '', phone: '', blood_group: '',
        address_line1: '', address_line2: '', city: '', state: '', pincode: '',
        emergency_name: '', emergency_phone: '', emergency_relation: '',
        allergies: '', chronic_conditions: '',
        age: '', gender: '', height_cm: '', weight_kg: ''
    });
    const [saveSuccess, setSaveSuccess] = useState('');

    useEffect(() => {
        fetchCoreInfo();
    }, []);

    const fetchCoreInfo = async () => {
        try {
            const data = await profileService.getMe();
            setCoreInfo(data);
            setCoreFormData({
                full_name: data.user?.full_name || '', phone: data.profile?.phone || '', blood_group: data.profile?.blood_group || '',
                address_line1: data.profile?.address_line1 || '', address_line2: data.profile?.address_line2 || '',
                city: data.profile?.city || '', state: data.profile?.state || '', pincode: data.profile?.pincode || '',
                emergency_name: data.profile?.emergency_name || '', emergency_phone: data.profile?.emergency_phone || '', emergency_relation: data.profile?.emergency_relation || '',
                allergies: data.profile?.allergies || '', chronic_conditions: data.profile?.chronic_conditions || '',
                age: data.profile?.age || '', gender: data.profile?.gender || '', height_cm: data.profile?.height_cm || '', weight_kg: data.profile?.weight_kg || '',
            });
        } catch (err) { console.error('Failed to load core info', err); }
    };

    const handleSaveCoreInfo = async () => {
        try { await profileService.updateMe(coreFormData); setSaveSuccess('Profile updated!'); setTimeout(() => setSaveSuccess(''), 3000); setIsEditingCore(false); fetchCoreInfo(); }
        catch (err) { console.error('Failed to update profile', err); }
    };

    const handleDownloadPassport = async () => {
        try { setLoading(true); const blob = await passportService.exportPassport(); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "medical_passport.pdf"; a.click(); URL.revokeObjectURL(url); }
        catch (err) { console.error(err); } finally { setLoading(false); }
    };

    const inputCls = "h-11 bg-slate-50 border-slate-200";
    const selectCls = "flex h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <header className="flex flex-col md:flex-row items-start justify-between gap-6 mb-12 border-b border-slate-200 pb-8">
                <div>
                    <h1 className="text-4xl font-extrabold text-black mb-2 flex items-center gap-3"><User size={36} className="text-blue-600" /> Patient Profile</h1>
                    <p className="text-slate-500 font-medium">Manage your clinical identity and core medical information.</p>
                </div>
                <Button onClick={handleDownloadPassport} disabled={loading} className="bg-blue-600 hover:bg-blue-700 font-bold gap-2">
                    {loading ? <Loader className="animate-spin" size={20} /> : <Download size={20} />} Export Passport PDF
                </Button>
            </header>

            <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-8">
                    <div className="space-y-8">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-bold text-black">Personal & Medical Basics</h3>
                            {!isEditingCore ? (
                                <Button variant="outline" onClick={() => setIsEditingCore(true)} className="gap-2 font-bold"><Edit3 size={18} /> Edit Profile</Button>
                            ) : (
                                <div className="flex items-center gap-3">
                                    {saveSuccess && <Badge className="bg-green-50 text-green-600 border-green-200">{saveSuccess}</Badge>}
                                    <Button variant="outline" onClick={() => setIsEditingCore(false)} className="font-bold">Cancel</Button>
                                    <Button onClick={handleSaveCoreInfo} className="bg-blue-600 hover:bg-blue-700 font-bold gap-2"><Save size={18} /> Save Changes</Button>
                                </div>
                            )}
                        </div>

                        {!isEditingCore && coreInfo ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-6">
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2"><User size={16} /> Patient Info</h4>
                                    <div className="space-y-4">
                                        {[
                                            ['Full Name', coreInfo.user?.full_name], ['Email', coreInfo.user?.email], ['Phone', coreInfo.profile?.phone],
                                            ['Age & Gender', `${coreInfo.profile?.age || '--'} Yrs, ${coreInfo.profile?.gender || '--'}`],
                                            ['Address', [coreInfo.profile?.address_line1, coreInfo.profile?.address_line2, coreInfo.profile?.city, coreInfo.profile?.state, coreInfo.profile?.pincode].filter(Boolean).join(', ')]
                                        ].map(([l, v]) => (
                                            <div key={l as string} className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">{l}</span><span className="font-extrabold text-black">{(v as string) || '--'}</span></div>
                                        ))}
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2"><ShieldCheck size={16} /> Medical Basics</h4>
                                    <div className="space-y-4">
                                        <div className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Blood Group</span><Badge className="bg-red-50 text-red-600 border-red-200">{coreInfo.profile?.blood_group || '--'}</Badge></div>
                                        <div className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Physiology</span><span className="font-extrabold text-black">{coreInfo.profile?.height_cm ? `${coreInfo.profile.height_cm}cm` : '--'} / {coreInfo.profile?.weight_kg ? `${coreInfo.profile.weight_kg}kg` : '--'}</span></div>
                                        <div className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Allergies</span><span className="font-extrabold text-black">{coreInfo.profile?.allergies || 'None'}</span></div>
                                        <div className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Chronic Conditions</span><span className="font-extrabold text-black">{coreInfo.profile?.chronic_conditions || 'None'}</span></div>
                                    </div>
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 mt-8"><MessageSquare size={16} /> Emergency Contact</h4>
                                    <div className="space-y-4">
                                        {[['Name', coreInfo.profile?.emergency_name], ['Relation', coreInfo.profile?.emergency_relation], ['Phone', coreInfo.profile?.emergency_phone]].map(([l, v]) => (
                                            <div key={l as string} className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">{l}</span><span className="font-extrabold text-black">{(v as string) || '--'}</span></div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : isEditingCore ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-5">
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Personal Info</h4>
                                    <div className="space-y-2"><Label className="font-bold text-slate-700">Full Name</Label><Input className={inputCls} value={coreFormData.full_name} onChange={e => setCoreFormData({ ...coreFormData, full_name: e.target.value })} /></div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">Age</Label><Input type="number" className={inputCls} value={coreFormData.age} onChange={e => setCoreFormData({ ...coreFormData, age: e.target.value })} /></div>
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">Gender</Label><select className={selectCls} value={coreFormData.gender} onChange={e => setCoreFormData({ ...coreFormData, gender: e.target.value })}><option value="">Select...</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div>
                                    </div>
                                    <div className="space-y-2"><Label className="font-bold text-slate-700">Phone</Label><Input type="tel" className={inputCls} value={coreFormData.phone} onChange={e => setCoreFormData({ ...coreFormData, phone: e.target.value })} /></div>
                                    <div className="space-y-2"><Label className="font-bold text-slate-700">Address Line 1</Label><Input className={inputCls} value={coreFormData.address_line1} onChange={e => setCoreFormData({ ...coreFormData, address_line1: e.target.value })} /></div>
                                    <div className="space-y-2"><Label className="font-bold text-slate-700">Address Line 2</Label><Input className={inputCls} value={coreFormData.address_line2} onChange={e => setCoreFormData({ ...coreFormData, address_line2: e.target.value })} /></div>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">City</Label><Input className={inputCls} value={coreFormData.city} onChange={e => setCoreFormData({ ...coreFormData, city: e.target.value })} /></div>
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">State</Label><Input className={inputCls} value={coreFormData.state} onChange={e => setCoreFormData({ ...coreFormData, state: e.target.value })} /></div>
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">Pincode</Label><Input className={inputCls} value={coreFormData.pincode} onChange={e => setCoreFormData({ ...coreFormData, pincode: e.target.value })} /></div>
                                    </div>
                                </div>
                                <div className="space-y-5">
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Medical Basics</h4>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">Blood Group</Label><Input className={inputCls} value={coreFormData.blood_group} onChange={e => setCoreFormData({ ...coreFormData, blood_group: e.target.value })} placeholder="e.g. O+" /></div>
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">Height (cm)</Label><Input type="number" className={inputCls} value={coreFormData.height_cm} onChange={e => setCoreFormData({ ...coreFormData, height_cm: e.target.value })} /></div>
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">Weight (kg)</Label><Input type="number" className={inputCls} value={coreFormData.weight_kg} onChange={e => setCoreFormData({ ...coreFormData, weight_kg: e.target.value })} /></div>
                                    </div>
                                    <div className="space-y-2"><Label className="font-bold text-slate-700">Allergies</Label><Input className={inputCls} value={coreFormData.allergies} onChange={e => setCoreFormData({ ...coreFormData, allergies: e.target.value })} placeholder="e.g. Dust, Peanuts" /></div>
                                    <div className="space-y-2"><Label className="font-bold text-slate-700">Chronic Conditions</Label><Input className={inputCls} value={coreFormData.chronic_conditions} onChange={e => setCoreFormData({ ...coreFormData, chronic_conditions: e.target.value })} placeholder="e.g. Asthma, Diabetes" /></div>
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-6">Emergency Contact</h4>
                                    <div className="space-y-2"><Label className="font-bold text-slate-700">Contact Name</Label><Input className={inputCls} value={coreFormData.emergency_name} onChange={e => setCoreFormData({ ...coreFormData, emergency_name: e.target.value })} /></div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">Relation</Label><Input className={inputCls} value={coreFormData.emergency_relation} onChange={e => setCoreFormData({ ...coreFormData, emergency_relation: e.target.value })} placeholder="e.g. Brother" /></div>
                                        <div className="space-y-2"><Label className="font-bold text-slate-700">Phone Number</Label><Input type="tel" className={inputCls} value={coreFormData.emergency_phone} onChange={e => setCoreFormData({ ...coreFormData, emergency_phone: e.target.value })} /></div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex justify-center py-20"><Loader className="animate-spin text-blue-600" size={40} /></div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default ProfilePage;
