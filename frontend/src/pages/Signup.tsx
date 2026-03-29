import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Mail, Lock, User, Loader } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/auth.service';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const SignupPage = () => {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await authService.register({ full_name: fullName, email, password });
            const role = authService.getRole();
            navigate(role === 'admin' ? '/admin/dashboard' : '/onboarding');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-white font-sans">
            {/* Left Column — Form */}
            <div className="w-full lg:w-1/2 flex flex-col justify-center px-8 lg:px-24">
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="w-full max-w-sm mx-auto"
                >
                    <Link to="/" className="inline-flex items-center mb-12 gap-2">
                        <div className="bg-blue-600 p-2 rounded-lg shadow-sm">
                            <ShieldCheck size={24} className="text-white" />
                        </div>
                        <span className="text-xl font-bold tracking-tight text-slate-800">
                            Trichy Health <span className="text-blue-600">Mini</span>
                        </span>
                    </Link>

                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-1">Sign up</h1>
                    <p className="text-slate-500 font-medium text-sm mb-10">
                        Create your secure professional health account.
                    </p>

                    <Card className="border-white/60 shadow-xl bg-white/85 backdrop-blur-xl">
                        <CardContent className="p-8">
                            <form onSubmit={handleSignup} className="space-y-6">
                                {error && (
                                    <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg font-medium">
                                        {error}
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <Label htmlFor="fullName" className="text-slate-700 font-bold">Full Name</Label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <Input
                                            id="fullName"
                                            type="text"
                                            placeholder="Doctor Name"
                                            className="pl-10 h-11 border-slate-300 focus-visible:ring-blue-500"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-slate-700 font-bold">Work Email</Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="doctor@example.com"
                                            className="pl-10 h-11 border-slate-300 focus-visible:ring-blue-500"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-slate-700 font-bold">Password</Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <Input
                                            id="password"
                                            type="password"
                                            placeholder="••••••••"
                                            className="pl-10 h-11 border-slate-300 focus-visible:ring-blue-500"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <Button type="submit" className="w-full h-11 bg-blue-600 hover:bg-blue-700 font-bold text-base mt-2" disabled={loading}>
                                    {loading ? <Loader className="animate-spin" size={20} /> : 'Create Account'}
                                </Button>
                            </form>

                            <p className="mt-8 text-slate-500 text-sm font-medium text-center">
                                Already have an account?{' '}
                                <Link to="/auth/login" className="text-blue-600 font-bold hover:underline">Log in</Link>
                            </p>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>

            {/* Right Column — Decorative */}
            <div className="hidden lg:flex w-1/2 bg-blue-50 relative overflow-hidden items-center justify-center">
                <div className="absolute inset-0 opacity-[0.03]" style={{
                    backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")"
                }} />
                <div className="absolute -top-[10%] -right-[10%] w-[500px] h-[500px] rounded-full bg-blue-200/50 blur-3xl" />
                <div className="absolute -bottom-[10%] -left-[10%] w-[600px] h-[600px] rounded-full bg-indigo-200/40 blur-3xl" />

                <div className="relative z-10 max-w-lg p-12 w-full">
                    <Card className="border-white/60 shadow-2xl bg-white/85 backdrop-blur-xl">
                        <CardContent className="p-10">
                            <div className="flex gap-2 mb-6">
                                <div className="w-3 h-3 rounded-full bg-red-400" />
                                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                                <div className="w-3 h-3 rounded-full bg-emerald-400" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-800 leading-snug mb-8 tracking-tight">
                                "Streamlined clinical intelligence for the modern practitioner."
                            </h2>
                            <div className="flex items-center gap-4 border-t border-slate-200/60 pt-6">
                                <Avatar className="h-12 w-12 bg-blue-100 text-blue-600">
                                    <AvatarFallback className="font-black text-lg bg-blue-100 text-blue-600">SC</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-extrabold text-slate-800 text-sm">Dr. Sarah Chen</p>
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5">Chief of Cardiology</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default SignupPage;
