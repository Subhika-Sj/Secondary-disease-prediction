import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    MapPin, Clock, Check, Loader, ArrowLeft,
    Hospital, CheckCircle2, X, Search, Navigation2
} from 'lucide-react';
import { hospitalService, type HospitalResult } from '../services/hospital.service';
import { profileService } from '../services/profile.service';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

const HospitalsPage = () => {
    const [nearbyHospitals, setNearbyHospitals] = useState<HospitalResult[]>([]);
    const [forYouHospitals, setForYouHospitals] = useState<HospitalResult[]>([]);
    const [loadingNearby, setLoadingNearby] = useState(true);
    const [profileCityMissing, setProfileCityMissing] = useState(false);
    const [currentCity, setCurrentCity] = useState('Chennai');
    const [selected, setSelected] = useState<HospitalResult | null>(null);
    const [attaching, setAttaching] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const location = useLocation();
    const navigate = useNavigate();
    const recordId = location.state?.recordId;

    useEffect(() => {
        const fetchForYou = async () => {
            try {
                const profileData = await profileService.getMe();
                const city = profileData?.profile?.city;
                if (city) {
                    const data = await hospitalService.getForYouHospitals();
                    setForYouHospitals(data.results || []);
                    setProfileCityMissing(false);
                } else {
                    setProfileCityMissing(true);
                    setForYouHospitals([]);
                }
            } catch (err: any) {
                if (err.response?.status === 400) setProfileCityMissing(true);
                console.error('Failed to load For You hospitals', err);
            } finally {
                // Done
            }
        };

        const fetchNearby = async () => {
            setLoadingNearby(true);
            try {
                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                        async (position) => {
                            const { latitude, longitude } = position.coords;
                            const detectedCity = await hospitalService.getCityFromCoords(latitude, longitude);
                            const cityToSearch = detectedCity || 'Chennai';
                            setCurrentCity(cityToSearch);
                            const data = await hospitalService.getNearbyHospitals(cityToSearch);
                            setNearbyHospitals(data.results || []);
                            setLoadingNearby(false);
                        },
                        async () => {
                            const data = await hospitalService.getNearbyHospitals('Chennai');
                            setCurrentCity('Chennai');
                            setNearbyHospitals(data.results || []);
                            setLoadingNearby(false);
                        }
                    );
                } else {
                    const data = await hospitalService.getNearbyHospitals('Chennai');
                    setNearbyHospitals(data.results || []);
                    setLoadingNearby(false);
                }
            } catch (err) {
                console.error('Failed to load nearby hospitals', err);
                setLoadingNearby(false);
            }
        };

        fetchForYou();
        fetchNearby();
    }, []);

    const handleAttach = async (hosp: HospitalResult) => {
        if (!recordId) return;
        setAttaching(true);
        try {
            await hospitalService.attachHospital(recordId, hosp);
            navigate('/records');
        } catch (err) {
            console.error('Attach failed', err);
        } finally {
            setAttaching(false);
        }
    };

    const filterHospitals = (list: HospitalResult[]) => {
        if (!searchTerm) return list;
        return list.filter(h =>
            h.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            h.address?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    };

    const renderHospitalCard = (hosp: HospitalResult) => (
        <Card
            key={hosp.name + hosp.address}
            onClick={() => setSelected(hosp)}
            className={`cursor-pointer group transition-all hover:shadow-lg border-slate-100 ${selected?.name === hosp.name ? 'ring-2 ring-blue-600 bg-blue-50/30' : 'hover:border-blue-200'}`}
        >
            <CardContent className="p-6">
                <div className="flex items-center gap-5">
                    <div className={`w-14 h-14 rounded-2xl flex shrink-0 items-center justify-center transition-all ${selected?.name === hosp.name ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600'}`}>
                        <Hospital size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-black text-black truncate">{hosp.name}</h3>
                            {hosp.verified && (
                                <Badge className="bg-blue-50 text-blue-600 border-blue-100 text-[10px] font-black uppercase tracking-tight gap-1">
                                    <CheckCircle2 size={12} />
                                </Badge>
                            )}
                        </div>
                        <p className="text-slate-500 text-xs font-bold flex items-center gap-2">
                            <MapPin size={12} className="text-slate-400 shrink-0" />
                            <span className="truncate">{hosp.address || 'Address not listed'}</span>
                        </p>
                    </div>
                    <ChevronRight size={20} className={`transition-all ${selected?.name === hosp.name ? 'text-blue-600 translate-x-1' : 'text-slate-200 group-hover:text-slate-400'}`} />
                </div>
            </CardContent>
        </Card>
    );

    return (
        <div className="relative min-h-screen bg-white">
            <div className={`transition-all duration-300 ${selected ? 'pr-0 xl:pr-[450px]' : ''}`}>
                <div className="py-12 px-8 max-w-7xl mx-auto">
                    <header className="mb-12">
                        <Button variant="ghost" onClick={() => navigate(-1)} className="text-slate-500 hover:text-black mb-8 font-black text-xs uppercase gap-2 px-0">
                            <ArrowLeft size={18} /> Back to Dashboard
                        </Button>
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div>
                                <h1 className="text-5xl font-black text-black tracking-tight flex items-center gap-4">
                                    Hospital Network
                                </h1>
                                <p className="text-slate-500 font-bold mt-2 text-lg">Professional healthcare facilities nearby.</p>
                            </div>
                            <div className="relative w-full md:w-96">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Input
                                    placeholder="Quick search clinical centers..."
                                    className="h-14 pl-12 bg-slate-50 border-slate-200 rounded-2xl font-bold text-base shadow-sm focus:ring-2 focus:ring-blue-500"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </header>

                    <div className="grid grid-cols-1 gap-12">
                        {/* Highlights Section */}
                        {forYouHospitals.length > 0 && !profileCityMissing && (
                            <section>
                                <h2 className="text-2xl font-black text-black mb-8 flex items-center gap-3">
                                    <div className="w-2 h-8 bg-blue-600 rounded-full" />
                                    Recommended Matches
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {filterHospitals(forYouHospitals).map(renderHospitalCard)}
                                </div>
                            </section>
                        )}

                        {/* Standard Network Section */}
                        <section>
                            <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-6">
                                <h2 className="text-2xl font-black text-black flex items-center gap-3">
                                    <div className="w-2 h-8 bg-slate-200 rounded-full" />
                                    Nearby Facilities
                                </h2>
                                <Badge variant="outline" className="h-8 px-4 border-slate-200 text-slate-500 font-black tracking-widest text-[10px] uppercase">
                                    Loc: {currentCity}
                                </Badge>
                            </div>

                            {loadingNearby ? (
                                <div className="flex flex-col items-center justify-center py-20 text-blue-600 gap-4">
                                    <Loader className="animate-spin" size={48} />
                                    <p className="font-black uppercase tracking-widest text-[10px]">Scanning regional network...</p>
                                </div>
                            ) : filterHospitals(nearbyHospitals).length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {filterHospitals(nearbyHospitals).map(renderHospitalCard)}
                                </div>
                            ) : (
                                <Card className="border-2 border-dashed border-slate-200 bg-slate-50/50">
                                    <CardContent className="p-20 text-center">
                                        <Hospital size={48} className="mx-auto text-slate-200 mb-4" />
                                        <p className="text-slate-400 font-black italic uppercase tracking-tighter">No facilities detected in this region.</p>
                                    </CardContent>
                                </Card>
                            )}
                        </section>
                    </div>
                </div>
            </div>

            {/* Premium Side Detail Panel */}
            <AnimatePresence>
                {selected && (
                    <>
                        {/* Overlay for mobile */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelected(null)}
                            className="fixed inset-0 bg-black/20 backdrop-blur-[2px] z-40 xl:hidden"
                        />

                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="fixed top-0 right-0 w-full md:w-[450px] h-screen bg-white shadow-[-20px_0_40px_rgba(0,0,0,0.05)] border-l border-slate-100 z-50 flex flex-col"
                        >
                            {/* Panel Header */}
                            <div className="p-8 pb-4 flex items-center justify-between shrink-0">
                                <Badge className="bg-blue-50 text-blue-600 border-blue-200 font-black text-[10px] uppercase tracking-widest">
                                    Clinical Center Details
                                </Badge>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setSelected(null)}
                                    className="rounded-xl hover:bg-slate-100 text-slate-400 hover:text-black"
                                >
                                    <X size={24} />
                                </Button>
                            </div>

                            <div className="p-8 pt-0 overflow-y-auto flex-1 custom-scrollbar">
                                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white mb-8 shadow-2xl shadow-blue-200">
                                    <Hospital size={40} />
                                </div>

                                <div className="space-y-2 mb-8">
                                    <h2 className="text-3xl font-black text-black leading-tight">{selected.name}</h2>
                                    {selected.verified && (
                                        <div className="flex items-center gap-2 text-green-600 font-black text-[10px] uppercase tracking-widest">
                                            <CheckCircle2 size={16} /> Verified Professional Partner
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-6">
                                    <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100">
                                        <div className="flex gap-4 items-start mb-6">
                                            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex shrink-0 items-center justify-center text-blue-600 shadow-sm">
                                                <MapPin size={20} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Location</p>
                                                <p className="text-black font-extrabold text-sm leading-relaxed">{selected.address || 'Address not available'}</p>
                                            </div>
                                        </div>

                                        <div className="flex gap-4 items-start">
                                            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex shrink-0 items-center justify-center text-emerald-600 shadow-sm">
                                                <Clock size={20} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
                                                <p className="text-emerald-600 font-extrabold text-sm italic">Available for appointments</p>
                                            </div>
                                        </div>
                                    </div>

                                    {selected.specialties && selected.specialties.length > 0 && (
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Core Specialties</p>
                                            <div className="flex flex-wrap gap-2">
                                                {selected.specialties.map((spec, i) => (
                                                    <Badge key={i} variant="outline" className="px-4 py-2 border-slate-200 text-slate-700 text-xs font-black rounded-xl bg-white shadow-sm">
                                                        {spec}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="mt-12 space-y-4">
                                    <a
                                        href={`https://www.google.com/maps?q=${selected.lat},${selected.lon}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block"
                                    >
                                        <Button className="w-full h-14 bg-black hover:bg-slate-900 text-white font-black rounded-2xl gap-3 text-base shadow-xl group">
                                            <Navigation2 size={24} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                                            View on Google Maps
                                        </Button>
                                    </a>

                                    {recordId && (
                                        <Button
                                            onClick={() => handleAttach(selected)}
                                            disabled={attaching}
                                            className="w-full h-14 bg-blue-600 hover:bg-blue-700 font-black rounded-2xl gap-3 text-base shadow-xl shadow-blue-100"
                                        >
                                            {attaching ? <Loader className="animate-spin" /> : <><Check size={24} /> Attach to Record</>}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

// Add ChevronRight manually as it might be missing or useful for the card
const ChevronRight = ({ size, className }: { size: number, className: string }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d="m9 18 6-6-6-6" />
    </svg>
);

export default HospitalsPage;
