import { useEffect, useState } from 'react';
import {
    Activity, ArrowRight, Calendar, ChevronRight, History,
    Info, Loader, PieChart, Plus, Search, ShieldCheck,
    Hospital, MapPin
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { profileService, type DashboardData } from '../services/profile.service';
import { hospitalService, type HospitalResult } from '../services/hospital.service';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const DashboardPage = () => {
    const [data, setData] = useState<DashboardData | null>(null);
    const [forYouHospitals, setForYouHospitals] = useState<HospitalResult[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            let currentProfile = null;
            try {
                const dashboardData = await profileService.getDashboard();
                setData(dashboardData);
                currentProfile = dashboardData.profile;
            } catch (err) {
                console.error('Failed to load dashboard', err);
            }
            try {
                if (currentProfile?.city) {
                    const hospitalsData = await hospitalService.getForYouHospitals(5000, 3);
                    setForYouHospitals(hospitalsData.results || []);
                } else {
                    setForYouHospitals([]);
                }
            } catch (err) {
                console.error('Failed to load hospital widget', err);
                setForYouHospitals([]);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <Loader className="animate-spin text-blue-600" size={40} />
            </div>
        );
    }

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            {/* Header */}
            <header className="flex flex-col md:flex-row items-start justify-between gap-6 mb-12">
                <div>
                    <h1 className="text-4xl font-extrabold text-black mb-2">
                        Hello, {data?.user.full_name.split(' ')[0]} 👋
                    </h1>
                    <p className="text-slate-500 font-medium">Welcome back to your professional health portal.</p>
                </div>
                <Link to="/predict">
                    <Button className="bg-blue-600 hover:bg-blue-700 font-bold gap-2 h-11">
                        <Plus size={20} /> New Prediction
                    </Button>
                </Link>
            </header>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-7">
                        <div className="flex items-center gap-4 mb-5">
                            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Activity size={24} /></div>
                            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Total Predictions</p>
                        </div>
                        <h2 className="text-4xl font-bold text-black">{data?.stats.total_predictions || 0}</h2>
                        <p className="text-sm text-blue-600 mt-2 font-semibold">Activity recorded this month</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-7">
                        <div className="flex items-center gap-4 mb-5">
                            <div className="p-3 bg-pink-50 text-pink-600 rounded-xl"><PieChart size={24} /></div>
                            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Last Disease Scan</p>
                        </div>
                        <h2 className="text-4xl font-bold text-black capitalize">{data?.stats.last_disease || 'None'}</h2>
                        <p className="text-sm text-pink-600 mt-2 font-semibold">Most recent clinical analysis</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Recent Predictions List */}
                <div className="lg:col-span-2">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-2xl font-bold text-black flex items-center gap-3">
                            <History size={24} className="text-blue-600" /> Recent History
                        </h3>
                        <Link to="/records" className="text-sm font-bold text-blue-600 hover:underline">View All Records</Link>
                    </div>

                    <div className="space-y-4">
                        {data?.recent_predictions.length === 0 ? (
                            <Card className="border-2 border-dashed border-slate-200 bg-slate-50">
                                <CardContent className="p-16 text-center">
                                    <Search size={48} className="mx-auto text-slate-300 mb-6" />
                                    <p className="text-slate-500 font-semibold mb-8">No medical records found in your profile.</p>
                                    <Link to="/predict">
                                        <Button variant="outline" className="gap-2 border-2 font-bold">
                                            Perform First Prediction <ArrowRight size={18} />
                                        </Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        ) : (
                            data?.recent_predictions.map((rec: any) => (
                                <Link to={`/records/${rec.id}`} key={rec.id} className="block no-underline">
                                    <Card className="hover:border-blue-200 hover:shadow-md transition-all cursor-pointer group border-slate-100">
                                        <CardContent className="p-6">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-6">
                                                    <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-700 font-extrabold uppercase text-sm">
                                                        {rec.disease_type.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="font-extrabold text-black capitalize text-lg">{rec.disease_type} Analysis</p>
                                                        <p className="text-sm text-slate-500 font-medium flex items-center gap-2 mt-1">
                                                            <Calendar size={14} /> {new Date(rec.created_at).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-8">
                                                    <div className="text-right hidden sm:block">
                                                        {rec.is_clinically_verified ? (
                                                            <Badge className="bg-blue-50 text-blue-600 border-blue-200 font-black text-[10px] uppercase tracking-widest gap-1">
                                                                <ShieldCheck size={14} /> Clinically Verified
                                                            </Badge>
                                                        ) : (
                                                            <>
                                                                <p className="text-sm font-bold text-slate-400">Pending Review</p>
                                                                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">AI Assessment</p>
                                                            </>
                                                        )}
                                                    </div>
                                                    <ChevronRight className="text-slate-300 group-hover:text-black group-hover:translate-x-1 transition-all" size={24} />
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </Link>
                            ))
                        )}
                    </div>
                </div>

                {/* Sidebar (Right Column) */}
                <div className="space-y-10">


                    {/* Profile Quick Info */}
                    <div>
                        <h3 className="text-2xl font-bold text-black mb-8 flex items-center gap-3">
                            <Info size={24} className="text-blue-600" /> Biometrics
                        </h3>
                        <Card className="bg-slate-50 border-slate-100">
                            <CardContent className="p-8">
                                <div className="space-y-6">
                                    {(() => {
                                        const items = [];
                                        if (data?.profile.age) items.push({ label: 'Age', value: `${data.profile.age} Years` });
                                        if (data?.profile.gender) items.push({ label: 'Gender', value: data.profile.gender });
                                        if (data?.profile.city) items.push({ label: 'Location', value: data.profile.city });

                                        if (data?.profile.height_cm || data?.profile.weight_kg) {
                                            const h = data?.profile.height_cm;
                                            const w = data?.profile.weight_kg;
                                            const val = [h ? `${h}cm` : null, w ? `${w}kg` : null].filter(Boolean).join(' / ');
                                            items.push({ label: 'Physiology', value: val });
                                        }

                                        if (items.length === 0) {
                                            return (
                                                <div className="text-center py-6">
                                                    <p className="text-sm text-slate-400 font-medium italic">Complete your profile to see biometrics here.</p>
                                                </div>
                                            );
                                        }

                                        return items.map(item => (
                                            <div key={item.label} className="flex justify-between items-center py-4 border-b border-slate-200 last:border-0">
                                                <span className="text-slate-500 font-bold text-sm uppercase tracking-wider">{item.label}</span>
                                                <span className="font-extrabold text-black">{item.value}</span>
                                            </div>
                                        ));
                                    })()}

                                    <div className="pt-6">
                                        <p className="text-xs text-slate-400 mb-4 uppercase font-extrabold tracking-widest">Medical Interest</p>
                                        <div className="flex flex-wrap gap-2">
                                            {data?.profile.interested_modules?.map(mod => (
                                                <Badge key={mod} variant="outline" className="px-4 py-2 border-slate-200 text-blue-700 text-xs font-bold capitalize shadow-sm bg-white">
                                                    {mod}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>

                                    <Link to="/profile">
                                        <Button variant="outline" className="w-full mt-8 gap-2 border-2 font-bold">
                                            Update Profile <ArrowRight size={16} />
                                        </Button>
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Recommended Hospitals Widget */}
                    <div>
                        <div className="flex items-center justify-between mb-8">
                            <h3 className="text-2xl font-bold text-black flex items-center gap-3">
                                <Hospital size={24} className="text-blue-600" /> Top Hospitals
                            </h3>
                            <Link to="/hospitals" className="text-sm font-bold text-blue-600 hover:underline">View All</Link>
                        </div>
                        <Card className="bg-slate-50 border-slate-100">
                            <CardContent className="p-6">
                                {forYouHospitals.length > 0 ? (
                                    <div className="space-y-3">
                                        {forYouHospitals.map((hosp, i) => (
                                            <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex shrink-0 items-center justify-center">
                                                    <Hospital size={18} />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-bold text-sm text-black truncate">{hosp.name}</p>
                                                    <p className="text-xs text-slate-500 truncate flex items-center gap-1 mt-0.5">
                                                        <MapPin size={10} className="shrink-0" /> {hosp.address}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                        <Link to="/hospitals" className="block text-center mt-4 text-sm font-bold text-blue-600 hover:text-blue-700">
                                            Explore Network
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="text-center py-6">
                                        <p className="text-sm text-slate-500 font-medium mb-4">Set your city to get personalized hospital recommendations.</p>
                                        <Link to="/profile">
                                            <Button variant="outline" size="sm" className="font-bold">Update Profile City</Button>
                                        </Link>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
