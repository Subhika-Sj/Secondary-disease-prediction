import { NavLink } from 'react-router-dom';
import {
    Home, Activity, Clock, MapPin, ShieldCheck, User,
    Users, MessageSquare, LayoutDashboard, Shield, Stethoscope
} from 'lucide-react';
import { authService } from '../services/auth.service';
import { Separator } from '@/components/ui/separator';

const Sidebar = () => {
    const navItems = [
        { to: '/dashboard', icon: <Home size={20} />, label: 'Dashboard' },
        { to: '/predict', icon: <Activity size={20} />, label: 'Predictions' },
        { to: '/records', icon: <Clock size={20} />, label: 'History' },
        { to: '/hospitals', icon: <MapPin size={20} />, label: 'Hospitals' },
        { to: '/profile', icon: <User size={20} />, label: 'Profile' },
    ];

    const adminItems = [
        { to: '/admin/dashboard', icon: <LayoutDashboard size={20} />, label: 'Admin Panel' },
        { to: '/admin/patients', icon: <Users size={20} />, label: 'Patients' },
        { to: '/admin/doctors', icon: <Shield size={20} />, label: 'Doctors' },
        { to: '/admin/feedback', icon: <MessageSquare size={20} />, label: 'AI Feedback' },
    ];

    const doctorItems = [
        { to: '/doctor/dashboard', icon: <Stethoscope size={20} />, label: 'Clinician Board' },
        { to: '/predict', icon: <Activity size={20} />, label: 'Test Diagnostic' },
        { to: '/records', icon: <Clock size={20} />, label: 'All Records' },
    ];

    const role = authService.getRole();

    const renderNavItem = (item: { to: string; icon: React.ReactNode; label: string }) => (
        <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm mb-1 transition-all duration-150 no-underline ${isActive
                    ? 'font-bold text-blue-700 bg-blue-600/10'
                    : 'font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                }`
            }
        >
            {item.icon}
            <span>{item.label}</span>
        </NavLink>
    );

    return (
        <aside className="w-64 min-w-[256px] h-screen sticky top-0 bg-slate-50 border-r border-slate-200 flex flex-col z-50 shrink-0">
            {/* Logo */}
            <div className="px-4 py-5 flex items-center gap-2.5 border-b border-slate-200">
                <div className="bg-blue-600 p-2 rounded-lg flex items-center justify-center shrink-0">
                    <ShieldCheck size={22} className="text-white" />
                </div>
                <span className="font-extrabold text-base uppercase tracking-tight text-black whitespace-nowrap">
                    Trichy <span className="text-blue-600">Health</span>
                </span>
            </div>

            {/* Nav Items */}
            <div className="flex-1 p-2 overflow-y-auto">
                {role !== 'doctor' && role !== 'admin' && (
                    <>
                        <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">Main Menu</p>
                        {navItems.map(renderNavItem)}
                    </>
                )}

                {role === 'doctor' && (
                    <>
                        <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2 mt-6">Clinical Workspace</p>
                        {doctorItems.map(renderNavItem)}
                    </>
                )}

                {role === 'admin' && (
                    <>
                        <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2 mt-6">Management</p>
                        {adminItems.map(renderNavItem)}
                    </>
                )}
            </div>

            {/* Footer */}
            <div className="p-3">
                <div className="bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl p-4 text-white">
                    <ShieldCheck size={20} className="opacity-80 mb-1.5" />
                    <div className="font-bold text-xs mb-0.5">Trichy Health Mini</div>
                    <div className="text-[0.7rem] opacity-80">Professional Edition v1.0</div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
