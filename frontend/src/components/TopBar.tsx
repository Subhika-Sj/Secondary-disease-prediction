import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/auth.service';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const TopBar = () => {
    const navigate = useNavigate();
    const userId = localStorage.getItem('user_id');

    const handleLogout = () => {
        authService.logout();
        navigate('/');
    };

    return (
        <header className="h-16 min-h-[64px] bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-40">
            <div className="flex items-center gap-4">
                <h2 className="font-bold text-lg text-slate-900">Trichy Health Portal</h2>
            </div>

            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2.5 py-1.5 px-3.5 bg-slate-50 rounded-full border border-slate-200">
                    <Avatar className="h-7 w-7">
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-500 text-white text-xs font-bold">
                            {userId?.charAt(0) || 'U'}
                        </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-semibold text-slate-600">ID: {userId}</span>
                </div>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="gap-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-all"
                >
                    <LogOut size={16} />
                    Logout
                </Button>
            </div>
        </header>
    );
};

export default TopBar;
