import { NavLink, useNavigate } from 'react-router-dom';
import {
    Home,
    Activity,
    Clock,
    MapPin,
    LogOut,
    ShieldCheck,
    User,
} from 'lucide-react';
import { authService } from '../services/auth.service';

const Navbar = () => {
    const navigate = useNavigate();
    const userId = localStorage.getItem('user_id');

    const handleLogout = () => {
        authService.logout();
        navigate('/');
    };

    const navItems = [
        { to: '/dashboard', icon: <Home size={20} />, label: 'Home' },
        { to: '/predict', icon: <Activity size={20} />, label: 'Predictions' },
        { to: '/records', icon: <Clock size={20} />, label: 'History' },
        { to: '/hospitals', icon: <MapPin size={20} />, label: 'Hospitals' },
        { to: '/profile', icon: <User size={20} />, label: 'Profile' },
    ];

    return (
        <nav className="fixed left-0 top-0 h-full w-20 md:w-64 bg-slate-50 border-r border-slate-200 flex flex-col items-center md:items-stretch py-8 px-4 z-50">
            <div className="flex items-center gap-3 px-2 mb-12 overflow-hidden">
                <div className="bg-blue-600 p-2 rounded-xl shrink-0">
                    <ShieldCheck size={24} className="text-white" />
                </div>
                <span className="hidden md:block font-bold text-lg tracking-tight uppercase text-black">Trichy <span className="text-blue-600">Health</span></span>
            </div>

            <div className="flex-grow space-y-2">
                {navItems.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) => `
              flex items-center gap-4 p-4 rounded-2xl transition-all
              ${isActive
                                ? 'bg-blue-600/10 text-blue-700 border border-blue-200 font-bold'
                                : 'text-slate-500 hover:bg-white hover:text-black hover:shadow-sm'}
            `}
                    >
                        {item.icon}
                        <span className="hidden md:block font-medium">{item.label}</span>
                    </NavLink>
                ))}
            </div>

            <div className="mt-auto space-y-4">
                <div className="hidden md:flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold">
                        {userId?.charAt(0) || 'U'}
                    </div>
                    <div className="overflow-hidden">
                        <p className="text-sm font-bold truncate text-black">Health Account</p>
                        <p className="text-xs text-slate-500 truncate">ID: #{userId}</p>
                    </div>
                </div>

                <button
                    onClick={handleLogout}
                    className="flex items-center gap-4 p-4 w-full rounded-2xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all font-medium"
                >
                    <LogOut size={20} />
                    <span className="hidden md:block">Logout</span>
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
