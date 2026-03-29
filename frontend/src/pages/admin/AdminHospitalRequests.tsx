import { useState, useEffect } from 'react';
import type { UnverifiedHospitalRequest, AdminHospital } from '../../services/admin.service';
import { adminService } from '../../services/admin.service';
import { CheckCircle, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

const AdminHospitalRequests = () => {
    const [requests, setRequests] = useState<UnverifiedHospitalRequest[]>([]);
    const [verifiedHospitals, setVerifiedHospitals] = useState<AdminHospital[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedAlias, setSelectedAlias] = useState<string | null>(null);
    const [selectedHospitalId, setSelectedHospitalId] = useState<number | ''>('');

    const fetchData = async () => {
        setLoading(true);
        try {
            const [reqsData, hospData] = await Promise.all([adminService.getHospitalRequests(50), adminService.getHospitals(100)]);
            setRequests(reqsData.results || []);
            setVerifiedHospitals(hospData.results || []);
            setError(null);
        } catch (err: any) { setError(err.response?.data?.message || 'Failed to load hospital requests'); } finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleMergeSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedAlias || !selectedHospitalId) return;
        try {
            await adminService.mergeHospitalRequest(selectedAlias, Number(selectedHospitalId));
            alert(`Successfully merged "${selectedAlias}" into selected hospital!`);
            setSelectedAlias(null);
            setSelectedHospitalId('');
            fetchData();
        } catch (err: any) { alert(err.response?.data?.message || 'Failed to merge hospital alias'); }
    };

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <header className="mb-12">
                <h1 className="text-4xl font-extrabold text-black mb-2">Unverified Hospital Requests</h1>
                <p className="text-slate-500 font-medium">Review new user-submitted hospital names and merge them into verified listings.</p>
            </header>

            {error && <div className="p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl font-medium mb-6">{error}</div>}

            <div className="flex flex-col lg:flex-row gap-10 items-start">
                <Card className="flex-1 w-full border-slate-200 shadow-sm">
                    <CardContent className="p-8 space-y-4">
                        {loading ? (
                            <div className="flex justify-center p-8 text-blue-600 font-semibold">Loading requests...</div>
                        ) : requests.length === 0 ? (
                            <Card className="border-2 border-dashed border-slate-200 bg-slate-50">
                                <CardContent className="p-12 text-center text-slate-500 font-bold">No pending hospital requests. All caught up!</CardContent>
                            </Card>
                        ) : (
                            requests.map(req => (
                                <div key={req.hospital_name} className="bg-slate-50 border border-slate-200 p-6 rounded-2xl flex justify-between items-center transition-all hover:border-orange-300 hover:shadow-sm">
                                    <div>
                                        <h3 className="flex items-center gap-2 font-bold text-black text-lg mb-1">
                                            <Clock size={16} className="text-orange-500" /> {req.hospital_name}
                                        </h3>
                                        <p className="text-sm text-slate-500 font-medium">Submitted {req.count} times</p>
                                    </div>
                                    <Button className="bg-blue-600 hover:bg-blue-700 font-bold" size="sm" onClick={() => setSelectedAlias(req.hospital_name)}>Resolve</Button>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>

                {selectedAlias && (
                    <Card className="w-full lg:w-[400px] shrink-0 border-t-4 border-t-blue-500 border-slate-200 shadow-sm sticky top-24">
                        <CardContent className="p-8">
                            <h3 className="text-2xl font-bold text-black mb-2">Resolve Request</h3>
                            <p className="text-sm text-slate-500 font-medium mb-6">Merge user-submitted alias into a verified entity.</p>
                            <div className="bg-slate-50 p-4 rounded-xl mb-6 border-l-4 border-orange-500 border-t border-r border-b border-slate-200">
                                <strong className="text-xs uppercase tracking-widest text-slate-500 block mb-1">Pending Alias:</strong>
                                <span className="text-lg font-bold text-black">"{selectedAlias}"</span>
                            </div>
                            <form onSubmit={handleMergeSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="font-bold text-slate-700">Map to Verified Hospital</Label>
                                    <select required value={selectedHospitalId} onChange={(e) => setSelectedHospitalId(Number(e.target.value))} className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                                        <option value="" disabled>Select a verified hospital...</option>
                                        {verifiedHospitals.map(h => (<option key={h.id} value={h.id}>{h.name} - {h.city}</option>))}
                                    </select>
                                </div>
                                <p className="text-xs text-slate-500 font-medium">All records using this alias will be permanently updated to link to the selected hospital.</p>
                                <div className="flex gap-4 mt-6">
                                    <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 font-bold gap-2"><CheckCircle size={18} /> Confirm</Button>
                                    <Button type="button" variant="outline" className="flex-1 font-bold" onClick={() => { setSelectedAlias(null); setSelectedHospitalId(''); }}>Cancel</Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default AdminHospitalRequests;
