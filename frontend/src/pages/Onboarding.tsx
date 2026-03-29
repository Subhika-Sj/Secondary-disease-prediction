import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, ArrowRight, Loader, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { profileService } from '../services/profile.service';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const OnboardingPage = () => {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const [form, setForm] = useState({
        age: 30, gender: 'Male', height_cm: 175, weight_kg: 75,
        city: 'Chennai', location_enabled: true, interested_modules: [] as string[]
    });

    const modules = ['diabetes', 'heart', 'stroke', 'parkinson'];

    const handleToggleModule = (mod: string) => {
        setForm(prev => ({
            ...prev,
            interested_modules: prev.interested_modules.includes(mod)
                ? prev.interested_modules.filter(m => m !== mod)
                : [...prev.interested_modules, mod]
        }));
    };

    const handleComplete = async () => {
        setLoading(true);
        try { await profileService.saveOnboarding(form); navigate('/dashboard'); } catch (err) { console.error('Onboarding failed', err); } finally { setLoading(false); }
    };

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-2xl w-full">
                <div className="text-center mb-10">
                    <div className="inline-flex items-center gap-2 mb-6">
                        <div className="bg-blue-600 p-2 rounded-lg"><ShieldCheck size={24} className="text-white" /></div>
                        <span className="text-xl font-bold tracking-tight uppercase text-black">Profile Setup</span>
                    </div>
                    <div className="flex justify-center gap-3 mb-6">
                        {[1, 2, 3].map(s => (
                            <div key={s} className={`h-1.5 w-12 rounded-full transition-all ${step >= s ? 'bg-blue-600' : 'bg-slate-200'}`} />
                        ))}
                    </div>
                </div>

                <Card className="border-slate-200 shadow-lg">
                    <CardContent className="p-10">
                        {step === 1 && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                                <div>
                                    <h2 className="text-2xl font-extrabold text-black mb-2">Personal Biometrics</h2>
                                    <p className="text-slate-500 font-medium leading-relaxed">Let's start with your basic physical information to personalize your health reports.</p>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="font-bold text-slate-700">Age</Label>
                                        <Input type="number" className="bg-slate-50 border-slate-200 h-11" value={form.age} onChange={(e) => setForm({ ...form, age: parseInt(e.target.value) })} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-bold text-slate-700">Gender</Label>
                                        <select className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>
                                <Button onClick={() => setStep(2)} className="w-full bg-blue-600 hover:bg-blue-700 h-12 font-bold text-lg gap-2 group">
                                    Continue <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </motion.div>
                        )}

                        {step === 2 && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                                <div>
                                    <h2 className="text-2xl font-extrabold text-black mb-2">Measurements & Location</h2>
                                    <p className="text-slate-500 font-medium text-sm leading-relaxed">Accurate height and weight are critical for metabolic risk modeling.</p>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="font-bold text-slate-700">Height (cm)</Label>
                                        <Input type="number" className="bg-slate-50 border-slate-200 h-11" value={form.height_cm} onChange={(e) => setForm({ ...form, height_cm: parseInt(e.target.value) })} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="font-bold text-slate-700">Weight (kg)</Label>
                                        <Input type="number" className="bg-slate-50 border-slate-200 h-11" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: parseInt(e.target.value) })} />
                                    </div>
                                    <div className="space-y-2 md:col-span-2">
                                        <Label className="font-bold text-slate-700">Current City</Label>
                                        <Input type="text" className="bg-slate-50 border-slate-200 h-11" placeholder="e.g. Chennai" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                                    </div>
                                </div>
                                <div className="flex gap-4">
                                    <Button variant="outline" onClick={() => setStep(1)} className="flex-1 h-12 font-bold">Back</Button>
                                    <Button onClick={() => setStep(3)} className="flex-[2] bg-blue-600 hover:bg-blue-700 h-12 font-bold text-lg gap-2 group">
                                        Next Step <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                                    </Button>
                                </div>
                            </motion.div>
                        )}

                        {step === 3 && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                                <div>
                                    <h2 className="text-2xl font-extrabold text-black mb-2">Areas of Interest</h2>
                                    <p className="text-slate-500 font-medium leading-relaxed">Select medical modules you want to prioritize in your dashboard.</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    {modules.map(mod => (
                                        <button
                                            key={mod}
                                            onClick={() => handleToggleModule(mod)}
                                            className={`p-5 rounded-2xl border-2 transition-all font-bold capitalize text-sm ${form.interested_modules.includes(mod) ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-blue-200'}`}
                                        >
                                            {mod}
                                        </button>
                                    ))}
                                </div>
                                <div className="bg-blue-50 p-5 rounded-2xl flex gap-4 text-blue-700 text-sm border border-blue-100">
                                    <Info size={24} className="shrink-0" />
                                    <p className="font-semibold leading-relaxed">This data will be used to initialize your secure medical profile. You can update these later in settings.</p>
                                </div>
                                <div className="flex gap-4">
                                    <Button variant="outline" onClick={() => setStep(2)} className="flex-1 h-12 font-bold">Back</Button>
                                    <Button onClick={handleComplete} disabled={loading} className="flex-[2] bg-blue-600 hover:bg-blue-700 h-12 font-bold text-lg gap-2 group">
                                        {loading ? <Loader className="animate-spin" size={24} /> : <>Complete Profile <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" /></>}
                                    </Button>
                                </div>
                            </motion.div>
                        )}
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
};

export default OnboardingPage;
