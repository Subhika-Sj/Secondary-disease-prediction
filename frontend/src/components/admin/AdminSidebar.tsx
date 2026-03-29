import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Building2, ClipboardList, LogOut, ShieldCheck, Shield, MessageSquare } from 'lucide-react';
import { authService } from '../../services/auth.service';
import { Button } from '@/components/ui/button';

const AdminSidebar = () => {
    const navigate = useNavigate();

    const menuItems = [
        { path: '/admin/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
        { path: '/admin/patients', icon: <Users size={20} />, label: 'Patients' },
        { path: '/admin/doctors', icon: <Shield size={20} />, label: 'Doctors' },
        { path: '/admin/feedback', icon: <MessageSquare size={20} />, label: 'AI Feedback' },
        { path: '/admin/hospitals', icon: <Building2 size={20} />, label: 'Hospitals' },
        { path: '/admin/hospital-requests', icon: <ClipboardList size={20} />, label: 'Requests Queue' },
    ];

    const handleLogout = () => {
        authService.logout();
        navigate('/');
    };

    return (
        <aside className="w-64 min-w-[256px] h-screen sticky top-0 bg-slate-50 border-r border-slate-200 flex flex-col z-50 shrink-0">
            <div className="px-4 py-5 flex items-center gap-2.5 border-b border-slate-200">
                <div className="bg-blue-600 p-2 rounded-lg flex items-center justify-center shrink-0">
                    <ShieldCheck size={22} className="text-white" />
                </div>
                <span className="font-extrabold text-base uppercase tracking-tight text-black whitespace-nowrap">
                    Trichy <span className="text-blue-600">Admin</span>
                </span>
            </div>

            <nav className="flex-1 p-2 overflow-y-auto">
                <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">Admin Management</p>
                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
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
                ))}
            </nav>

            <div className="p-3">
                <Button
                    variant="outline"
                    onClick={handleLogout}
                    className="w-full gap-2 text-red-500 border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all"
                >
                    <LogOut size={18} />
                    Logout
                </Button>
            </div>
        </aside>
    );
};

export default AdminSidebar;
