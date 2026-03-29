import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Clock, Search, Filter, Download, ChevronRight, FileText,
    Calendar, Hospital as HospitalIcon, CheckCircle2, PlusCircle,
    X, Building2, MapPin, ShieldCheck
} from 'lucide-react';
import { predictionService } from '../services/prediction.service';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const RecordsPage = () => {
    const navigate = useNavigate();
    const [records, setRecords] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
    const [selectedRecordId, setSelectedRecordId] = useState<number | null>(null);
    const [hospitalName, setHospitalName] = useState('');
    const [hospitalAddress, setHospitalAddress] = useState('');
    const [attaching, setAttaching] = useState(false);
    const [attachError, setAttachError] = useState('');

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const data = await predictionService.getHistory();
            setRecords(data.results || []);
        } catch (err) {
            console.error('Failed to load history', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchHistory(); }, []);

    const filteredRecords = records.filter(rec =>
        rec.disease_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (rec.hospital_name && rec.hospital_name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const handleDownloadPDF = async (recordId: number) => {
        try { await predictionService.downloadPDF(recordId); } catch (error) { console.error('Failed to download PDF', error); }
    };

    const openAttachModal = (recordId: number) => {
        setSelectedRecordId(recordId);
        setHospitalName('');
        setHospitalAddress('');
        setAttachError('');
        setIsAttachModalOpen(true);
    };

    const handleAttachHospital = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedRecordId) return;
        try {
            setAttaching(true);
            setAttachError('');
            await predictionService.attachHospital(selectedRecordId, { name: hospitalName, address: hospitalAddress });
            setIsAttachModalOpen(false);
            await fetchHistory();
        } catch (err: any) {
            console.error('Failed to attach hospital', err);
            setAttachError(err.response?.data?.detail || 'Failed to attach hospital. Please try again.');
        } finally {
            setAttaching(false);
        }
    };

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <header className="mb-12">
                <h1 className="text-4xl font-extrabold text-black mb-2">Clinical Archive</h1>
                <p className="text-slate-500 font-medium">Securely stored history of your diagnostic analyses and reports.</p>
            </header>

            {/* Search & Filter */}
            <div className="flex flex-col md:flex-row gap-4 mb-10">
                <div className="relative flex-grow">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <Input
                        placeholder="Search by analysis type or hospital..."
                        className="pl-12 h-12 bg-slate-50 border-slate-200 font-medium"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <Button variant="outline" className="gap-2 border-2 px-8 h-12 font-bold">
                    <Filter size={20} /> Filter Archives
                </Button>
            </div>

            <div className="space-y-6">
                {loading ? (
                    <div className="flex justify-center p-20 text-blue-600 font-bold uppercase tracking-widest"><Clock className="animate-spin mr-3" /> Fetching Archive...</div>
                ) : filteredRecords.length === 0 ? (
                    <Card className="border-2 border-dashed border-slate-200 bg-slate-50">
                        <CardContent className="p-20 text-center">
                            <FileText size={64} className="mx-auto text-slate-200 mb-6" />
                            <p className="text-slate-400 font-extrabold text-xl">No Clinical Records Found</p>
                            <p className="text-slate-400 font-medium mt-2">Adjust your search or perform a new prediction scan.</p>
                        </CardContent>
                    </Card>
                ) : (
                    filteredRecords.map(rec => (
                        <motion.div layout key={rec.id}>
                            <Card className="hover:border-blue-200 hover:shadow-lg transition-all group border-slate-100">
                                <CardContent className="p-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
                                    <div className="flex items-center gap-8">
                                        <div className="w-20 h-20 rounded-2xl bg-slate-50 flex flex-col items-center justify-center group-hover:bg-blue-50 transition-colors border border-slate-100 min-w-[80px]">
                                            <span className="text-slate-400 text-xs font-black uppercase tracking-tighter">Scan</span>
                                            <span className="text-blue-600 text-2xl font-black">{rec.disease_type.charAt(0).toUpperCase()}</span>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-3 mb-2 flex-wrap">
                                                <h3 className="text-2xl font-black text-black capitalize">{rec.disease_type} Analysis</h3>
                                                {rec.hospital_verified ? (
                                                    <Badge className="bg-green-50 text-green-700 border-green-100 text-[10px] font-black uppercase tracking-widest gap-1">
                                                        <CheckCircle2 size={12} /> Hospital Verified
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest border-slate-200 text-slate-500">
                                                        Hospital Pending
                                                    </Badge>
                                                )}
                                                {rec.is_clinically_verified && (
                                                    <Badge className="bg-blue-50 text-blue-700 border-blue-100 text-[10px] font-black uppercase tracking-widest gap-1">
                                                        <ShieldCheck size={12} /> Clinician Verified
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="flex flex-wrap gap-6 text-slate-500 text-sm font-semibold">
                                                <p className="flex items-center gap-2">
                                                    <Calendar size={16} className="text-slate-300" /> {new Date(rec.created_at).toLocaleDateString()}
                                                </p>
                                                {rec.hospital_name && (
                                                    <p className="flex items-center gap-2 text-blue-700 font-bold truncate max-w-[200px] sm:max-w-xs">
                                                        <HospitalIcon size={16} className="text-blue-300" /> {rec.hospital_name}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-3 mt-4 md:mt-0">
                                        {!rec.hospital_verified && (
                                            <Button variant="outline" onClick={() => openAttachModal(rec.id)} className="gap-2 shadow-sm border-slate-200 hover:border-blue-500 hover:text-blue-600 font-bold">
                                                <PlusCircle size={18} /> <span className="hidden sm:inline">Attach Hospital</span>
                                            </Button>
                                        )}
                                        <Button variant="outline" onClick={() => handleDownloadPDF(rec.id)} className="gap-2 shadow-sm border-slate-200 hover:border-blue-500 hover:text-blue-600 font-bold">
                                            <Download size={18} /> PDF
                                        </Button>
                                        <Button onClick={() => navigate(`/records/${rec.id}`)} className="gap-2 bg-blue-600 hover:bg-blue-700 shadow-md font-bold">
                                            Details <ChevronRight size={18} />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))
                )}
            </div>

            {/* Attach Hospital Modal */}
            <AnimatePresence>
                {isAttachModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        >
                            <Card className="w-full max-w-md shadow-2xl border-slate-100">
                                <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                    <div>
                                        <h2 className="text-xl font-black text-slate-800">Attach Hospital</h2>
                                        <p className="text-sm font-medium text-slate-500 mt-1">Link a medical facility to this record</p>
                                    </div>
                                    <Button variant="ghost" size="sm" onClick={() => setIsAttachModalOpen(false)} className="text-slate-400 hover:text-red-500 hover:bg-red-50">
                                        <X size={20} />
                                    </Button>
                                </div>
                                <CardContent className="p-8">
                                    <form onSubmit={handleAttachHospital} className="space-y-5">
                                        {attachError && (
                                            <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium">{attachError}</div>
                                        )}
                                        <div className="space-y-2">
                                            <Label className="font-bold">Hospital Name <span className="text-red-500">*</span></Label>
                                            <div className="relative">
                                                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                <Input required value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} className="pl-10 h-11 bg-slate-50 border-slate-200" placeholder="e.g. Apollo Hospitals" />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="font-bold">Hospital Address <span className="text-slate-400 font-normal">(Optional)</span></Label>
                                            <div className="relative">
                                                <MapPin className="absolute left-3 top-3 text-slate-400" size={18} />
                                                <textarea
                                                    value={hospitalAddress}
                                                    onChange={(e) => setHospitalAddress(e.target.value)}
                                                    className="flex w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 pl-10 text-sm min-h-[100px] resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                    placeholder="Enter full address details..."
                                                />
                                            </div>
                                        </div>
                                        <div className="pt-4 flex gap-3">
                                            <Button type="button" variant="outline" onClick={() => setIsAttachModalOpen(false)} className="flex-1 font-bold" disabled={attaching}>Cancel</Button>
                                            <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 font-bold gap-2" disabled={attaching || !hospitalName.trim()}>
                                                {attaching ? <><Clock className="animate-spin" size={18} /> Linking...</> : 'Confirm Link'}
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default RecordsPage;
