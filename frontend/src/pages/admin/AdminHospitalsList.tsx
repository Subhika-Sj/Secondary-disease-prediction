import { useState, useEffect } from 'react';
import type { AdminHospital } from '../../services/admin.service';
import { adminService } from '../../services/admin.service';
import { Search, Plus, MapPin, Building } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

const AdminHospitalsList = () => {
    const [hospitals, setHospitals] = useState<AdminHospital[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [totalCount, setTotalCount] = useState(0);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const navigate = useNavigate();

    const [formData, setFormData] = useState({ name: '', address: '', city: '', state: '', pincode: '', phone: '', lat: 0, lon: 0, specialties: '' });

    const fetchHospitals = async (search: string = '') => {
        setLoading(true);
        try { const data = await adminService.getHospitals(100, search); setHospitals(data.results); setTotalCount(data.count); setError(null); } catch (err: any) { setError(err.response?.data?.message || 'Failed to load hospitals'); } finally { setLoading(false); }
    };

    useEffect(() => { fetchHospitals(); }, []);

    const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchHospitals(searchTerm); };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const payload = { ...formData, specialties: formData.specialties.split(',').map(s => s.trim()).filter(s => s !== '') };
            await adminService.createHospital(payload);
            setShowCreateForm(false);
            setFormData({ name: '', address: '', city: '', state: '', pincode: '', phone: '', lat: 0, lon: 0, specialties: '' });
            fetchHospitals(searchTerm);
        } catch (err: any) { alert(err.response?.data?.message || 'Failed to create hospital'); }
    };

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <header className="flex flex-col md:flex-row items-start justify-between gap-6 mb-12">
                <div>
                    <h1 className="text-4xl font-extrabold text-black mb-2">Verified Hospitals</h1>
                    <p className="text-slate-500 font-medium">Total: {totalCount}</p>
                </div>
                <div className="flex flex-col md:flex-row gap-4 items-center w-full md:w-auto">
                    <form onSubmit={handleSearch} className="flex gap-2 w-full md:w-auto">
                        <div className="relative flex-grow md:flex-grow-0">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <Input placeholder="Search hospitals..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 h-11 bg-white border-slate-200 w-full md:w-[250px]" />
                        </div>
                        <Button type="submit" className="bg-blue-600 hover:bg-blue-700 font-bold">Search</Button>
                    </form>
                    <Button className="bg-blue-600 hover:bg-blue-700 font-bold gap-2" onClick={() => setShowCreateForm(!showCreateForm)}>
                        <Plus size={18} /> Add Hospital
                    </Button>
                </div>
            </header>

            {error && <div className="p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl font-medium mb-6">{error}</div>}

            <div className="flex flex-col lg:flex-row gap-10 items-start">
                <Card className="flex-1 w-full border-slate-200 shadow-sm">
                    <CardContent className="p-8">
                        {loading ? (
                            <div className="flex justify-center p-8 text-blue-600 font-semibold">Loading hospitals...</div>
                        ) : hospitals.length === 0 ? (
                            <div className="flex justify-center p-8 text-slate-500">No verified hospitals found.</div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {hospitals.map(hospital => (
                                    <div key={hospital.id} className="bg-slate-50 border border-slate-200 p-6 rounded-2xl cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group" onClick={() => navigate(`/admin/hospitals/${hospital.id}`)}>
                                        <h3 className="flex items-center gap-2 font-bold text-black text-lg mb-2">
                                            <Building size={18} className="text-blue-600" /> {hospital.name}
                                        </h3>
                                        <p className="flex items-center gap-2 text-sm text-slate-500 font-medium mb-1">
                                            <MapPin size={14} /> {hospital.address}, {hospital.city}
                                        </p>
                                        <p className="text-sm text-slate-500 font-medium">Phone: {hospital.phone || 'N/A'}</p>
                                        {hospital.specialties && hospital.specialties.length > 0 && (
                                            <div className="flex flex-wrap gap-2 mt-4">
                                                {hospital.specialties.map(s => (
                                                    <Badge key={s} className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-bold">{s}</Badge>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {showCreateForm && (
                    <Card className="w-full lg:w-[400px] shrink-0 border-slate-200 shadow-sm sticky top-24">
                        <CardContent className="p-8">
                            <h3 className="text-2xl font-bold text-black mb-6">Add Hospital</h3>
                            <form onSubmit={handleCreate} className="space-y-4">
                                {[
                                    { label: 'Hospital Name *', key: 'name', required: true },
                                    { label: 'Address *', key: 'address', required: true },
                                ].map(f => (
                                    <div key={f.key} className="space-y-2">
                                        <Label className="font-bold text-slate-700 text-sm">{f.label}</Label>
                                        <Input required={f.required} value={(formData as any)[f.key]} onChange={e => setFormData({ ...formData, [f.key]: e.target.value })} className="h-11 bg-slate-50 border-slate-200" />
                                    </div>
                                ))}
                                <div className="flex gap-4">
                                    <div className="space-y-2 flex-1">
                                        <Label className="font-bold text-slate-700 text-sm">City *</Label>
                                        <Input required value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} className="h-11 bg-slate-50 border-slate-200" />
                                    </div>
                                    <div className="space-y-2 flex-1">
                                        <Label className="font-bold text-slate-700 text-sm">State *</Label>
                                        <Input required value={formData.state} onChange={e => setFormData({ ...formData, state: e.target.value })} className="h-11 bg-slate-50 border-slate-200" />
                                    </div>
                                </div>
                                <div className="flex gap-4">
                                    <div className="space-y-2 flex-1">
                                        <Label className="font-bold text-slate-700 text-sm">Pincode</Label>
                                        <Input value={formData.pincode} onChange={e => setFormData({ ...formData, pincode: e.target.value })} className="h-11 bg-slate-50 border-slate-200" />
                                    </div>
                                    <div className="space-y-2 flex-1">
                                        <Label className="font-bold text-slate-700 text-sm">Phone</Label>
                                        <Input value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="h-11 bg-slate-50 border-slate-200" />
                                    </div>
                                </div>
                                <div className="flex gap-4">
                                    <div className="space-y-2 flex-1">
                                        <Label className="font-bold text-slate-700 text-sm">Latitude</Label>
                                        <Input type="number" step="any" value={formData.lat} onChange={e => setFormData({ ...formData, lat: parseFloat(e.target.value) || 0 })} className="h-11 bg-slate-50 border-slate-200" />
                                    </div>
                                    <div className="space-y-2 flex-1">
                                        <Label className="font-bold text-slate-700 text-sm">Longitude</Label>
                                        <Input type="number" step="any" value={formData.lon} onChange={e => setFormData({ ...formData, lon: parseFloat(e.target.value) || 0 })} className="h-11 bg-slate-50 border-slate-200" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="font-bold text-slate-700 text-sm">Specialties</Label>
                                    <Input placeholder="e.g., Cardiology, Neurology" value={formData.specialties} onChange={e => setFormData({ ...formData, specialties: e.target.value })} className="h-11 bg-slate-50 border-slate-200" />
                                </div>
                                <div className="flex gap-4 mt-6">
                                    <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 font-bold">Save Hospital</Button>
                                    <Button type="button" variant="outline" className="flex-1 font-bold" onClick={() => setShowCreateForm(false)}>Cancel</Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default AdminHospitalsList;
