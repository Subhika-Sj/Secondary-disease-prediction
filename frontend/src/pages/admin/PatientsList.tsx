import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search,
    ChevronRight,
    Filter,
    Mail,
    MapPin,
    Droplets,
    RotateCcw
} from 'lucide-react';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import type { PatientListItem } from '../../services/admin.service';
import { adminService } from '../../services/admin.service';

const PatientsList = () => {
    const [patients, setPatients] = useState<PatientListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [genderFilter, setGenderFilter] = useState('all');
    const [bloodGroupFilter, setBloodGroupFilter] = useState('all');
    const [totalCount, setTotalCount] = useState(0);
    const navigate = useNavigate();

    const fetchPatients = async () => {
        setLoading(true);
        try {
            const data = await adminService.getPatients(
                100,
                searchTerm,
                genderFilter === 'all' ? '' : genderFilter,
                bloodGroupFilter === 'all' ? '' : bloodGroupFilter
            );
            setPatients(data.results);
            setTotalCount(data.count);
            setError(null);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to load patients');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchPatients();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, genderFilter, bloodGroupFilter]);

    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const genders = ['male', 'female', 'other'];

    const resetFilters = () => {
        setSearchTerm('');
        setGenderFilter('all');
        setBloodGroupFilter('all');
    };

    return (
        <div className="container py-10 px-6 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                        Patients Management
                    </h1>
                    <p className="text-slate-500 font-medium">
                        View and manage patient records across the medical portal.
                    </p>
                </div>
                <div className="hidden md:flex flex-col items-end">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Database Sync</span>
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-sm font-semibold text-slate-700">Live Status</span>
                    </div>
                </div>
            </div>

            {/* Stats Summary Area */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-white/50 backdrop-blur-sm border-slate-200 shadow-sm transition-all hover:shadow-md hover:border-blue-200 group">
                    <CardHeader className="p-6 pb-2">
                        <CardTitle className="text-sm font-bold text-slate-500 uppercase tracking-widest group-hover:text-blue-600 transition-colors">
                            Total Registrations
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 pt-0">
                        <div className="text-4xl font-black text-slate-900 tracking-tighter">
                            {totalCount.toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filter Bar */}
            <Card className="border-slate-200 shadow-sm overflow-hidden bg-slate-50/30">
                <CardContent className="p-5">
                    <div className="flex flex-col lg:flex-row gap-4">
                        <div className="relative flex-grow min-w-[300px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <Input
                                placeholder="Search by name, email or medical ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 h-11 bg-white border-slate-200 focus-visible:ring-blue-500 transition-all"
                            />
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <Select value={genderFilter} onValueChange={setGenderFilter}>
                                <SelectTrigger className="w-[150px] h-11 bg-white border-slate-200 capitalize">
                                    <div className="flex items-center gap-2">
                                        <Filter size={14} className="text-slate-400" />
                                        <SelectValue placeholder="All Genders" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Genders</SelectItem>
                                    {genders.map(g => (
                                        <SelectItem key={g} value={g} className="capitalize">{g}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select value={bloodGroupFilter} onValueChange={setBloodGroupFilter}>
                                <SelectTrigger className="w-[150px] h-11 bg-white border-slate-200">
                                    <div className="flex items-center gap-2">
                                        <Droplets size={14} className="text-slate-400" />
                                        <SelectValue placeholder="All Blood" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Blood</SelectItem>
                                    {bloodGroups.map(bg => (
                                        <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {(searchTerm || (genderFilter && genderFilter !== 'all') || (bloodGroupFilter && bloodGroupFilter !== 'all')) && (
                                <Button
                                    variant="ghost"
                                    onClick={resetFilters}
                                    className="h-11 px-4 text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-bold"
                                >
                                    <RotateCcw size={16} className="mr-2" />
                                    Reset
                                </Button>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Error Message */}
            {error && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm font-semibold flex items-center gap-2 animate-in slide-in-from-top-2">
                    <Filter size={16} />
                    {error}
                </div>
            )}

            {/* Main Table Content */}
            <Card className="border-slate-200 shadow-lg overflow-hidden bg-white">
                <Table>
                    <TableHeader className="bg-slate-50/80 border-b border-slate-200">
                        <TableRow>
                            <TableHead className="w-[30%] px-6 h-14 font-bold text-slate-900 uppercase tracking-widest text-[11px]">Patient Details</TableHead>
                            <TableHead className="w-[15%] text-center font-bold text-slate-900 uppercase tracking-widest text-[11px]">Demographics</TableHead>
                            <TableHead className="w-[15%] text-center font-bold text-slate-900 uppercase tracking-widest text-[11px]">Blood Type</TableHead>
                            <TableHead className="w-[25%] font-bold text-slate-900 uppercase tracking-widest text-[11px]">Location</TableHead>
                            <TableHead className="w-[15%] text-right px-6 font-bold text-slate-900 uppercase tracking-widest text-[11px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array(8).fill(0).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell colSpan={5} className="py-6 px-6">
                                        <div className="flex items-center space-x-4">
                                            <div className="h-10 w-10 rounded-full bg-slate-100 animate-pulse" />
                                            <div className="space-y-2">
                                                <div className="h-4 w-[200px] bg-slate-100 animate-pulse rounded" />
                                                <div className="h-3 w-[150px] bg-slate-50 animate-pulse rounded" />
                                            </div>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : patients.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-[400px] text-center">
                                    <div className="flex flex-col items-center justify-center space-y-4">
                                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                                            <Search size={32} />
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-xl font-bold text-slate-900">No matches found</p>
                                            <p className="text-slate-500 text-sm max-w-xs mx-auto">
                                                Try adjusting your filters or search terms to find the patient you're looking for.
                                            </p>
                                        </div>
                                        <Button variant="outline" onClick={resetFilters} className="font-bold">
                                            Clear All Filters
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            patients.map(patient => (
                                <TableRow key={patient.id} className="group hover:bg-slate-50/50 transition-colors cursor-default border-b border-slate-100 last:border-0 h-20">
                                    <TableCell className="px-6 py-4">
                                        <div className="flex items-center gap-4">
                                            <div className="relative">
                                                <div className="w-11 h-11 rounded-full bg-blue-600/10 text-blue-700 flex items-center justify-center font-black text-sm border-2 border-white shadow-sm transition-transform group-hover:scale-105">
                                                    {patient.full_name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-white rounded-full flex items-center justify-center shadow-sm">
                                                    <div className="w-2.5 h-2.5 bg-green-500 rounded-full border border-white" />
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                                                    {patient.full_name}
                                                </div>
                                                <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                                                    <Mail size={12} className="text-slate-400 group-hover:text-blue-400" />
                                                    {patient.email}
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <div className="inline-flex flex-col items-center">
                                            <span className="text-sm font-bold text-slate-700">{patient.age || '--'} Yrs</span>
                                            <Badge variant="outline" className="text-[9px] uppercase font-black tracking-widest py-0 px-2 border-slate-200 mt-1 h-4">
                                                {patient.gender || 'Unknown'}
                                            </Badge>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {patient.blood_group ? (
                                            <Badge className="bg-red-500/10 hover:bg-red-500/20 text-red-600 border-red-200 font-black px-3">
                                                {patient.blood_group}
                                            </Badge>
                                        ) : (
                                            <span className="text-slate-300 font-bold">--</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                            <div className="w-7 h-7 rounded-sm bg-slate-50 flex items-center justify-center border border-slate-100">
                                                <MapPin size={12} className="text-slate-400" />
                                            </div>
                                            <span className="capitalize">{patient.city || 'Not provided'}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right px-6">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => navigate(`/admin/patients/${patient.id}`)}
                                                className="h-9 font-bold bg-white text-blue-600 border-blue-100 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                            >
                                                Details
                                                <ChevronRight size={14} className="ml-1" />
                                            </Button>
                                        </div>
                                        <div className="block group-hover:hidden text-slate-300 italic text-[10px] font-bold">
                                            #{patient.id}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>

                {/* Table Footer */}
                <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        Showing {patients.length} results of {totalCount} total
                    </div>
                    <div className="flex items-center gap-4">
                        <Separator orientation="vertical" className="h-6 bg-slate-200 hidden sm:block" />
                        <div className="text-[10px] font-black text-slate-400 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full border-2 border-blue-500 animate-spin border-t-transparent" />
                            Auto-update: On
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );
};

export default PatientsList;
