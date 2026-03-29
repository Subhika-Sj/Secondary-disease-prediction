import { useState } from 'react';
import { motion } from 'framer-motion';
import {
    Activity, Heart, Brain, Stethoscope, ShieldCheck,
    ArrowRight, Zap, MapPin, FileText
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const LandingPage = () => {
    const [hoveredModule, setHoveredModule] = useState<string | null>(null);

    const modules = [
        { id: 'diabetes', title: 'Diabetes Analysis', icon: <Activity className="text-blue-600" />, desc: 'Predictive modeling based on glucose, BMI, and metabolic history.' },
        { id: 'heart', title: 'Cardiac Health', icon: <Heart className="text-red-600" />, desc: 'Comprehensive heart risk assessment using clinical parameters.' },
        { id: 'stroke', title: 'Stroke Prevention', icon: <Brain className="text-blue-700" />, desc: 'Early detection of stroke risks based on lifestyle and health data.' },
        { id: 'parkinson', title: 'Parkinson Detect', icon: <Stethoscope className="text-green-600" />, desc: 'Vocal and motor symptom analysis for early Parkinson markers.' },
    ];

    return (
        <div className="min-h-screen bg-white text-slate-900">
            {/* Navigation */}
            <nav className="fixed top-0 w-full z-50 bg-white/80 border-b border-slate-100 px-6 py-4 flex justify-between items-center backdrop-blur-md">
                <div className="flex items-center gap-2">
                    <div className="bg-blue-600 p-2 rounded-lg">
                        <ShieldCheck size={24} className="text-white" />
                    </div>
                    <span className="text-xl font-bold tracking-tight uppercase text-black">Trichy Health <span className="text-blue-600">Mini</span></span>
                </div>
                <div className="flex items-center gap-4">
                    <Link to="/auth/login">
                        <Button variant="ghost" className="text-sm font-semibold text-slate-600 hover:text-black">Login</Button>
                    </Link>
                    <Link to="/auth/signup">
                        <Button className="bg-blue-600 hover:bg-blue-700 text-sm font-bold">Create Account</Button>
                    </Link>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="pt-32 pb-20 px-6 max-w-6xl mx-auto">
                <div className="max-w-4xl mx-auto text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        <Badge variant="outline" className="py-1 px-3 border-blue-100 bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-widest mb-6">
                            Professional AI Healthcare
                        </Badge>
                        <h1 className="text-5xl md:text-7xl font-extrabold mb-8 leading-tight text-black">
                            Predictive Health <br />
                            <span className="text-blue-600">At Your Fingertips</span>
                        </h1>
                        <p className="text-xl text-slate-600 mb-12 max-w-2xl mx-auto leading-relaxed font-medium">
                            Unified health monitoring and disease prediction. Get instant results, find nearby hospitals, and generate detailed medical reports in seconds.
                        </p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                            <Link to="/auth/signup">
                                <Button className="bg-blue-600 hover:bg-blue-700 h-12 px-8 text-base font-bold gap-2 group">
                                    Start Now <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </Link>
                            <a href="https://github.com/harichselvamc/trichy.git" target="_blank" rel="noopener noreferrer">
                                <Button variant="outline" className="h-12 px-8 text-base font-bold border-slate-200">Watch Demo</Button>
                            </a>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Modules Grid */}
            <section className="py-20 px-6 max-w-6xl mx-auto">
                <div className="flex justify-between items-end mb-12">
                    <div>
                        <h2 className="text-3xl font-bold mb-4 text-black">Diagnostic Modules</h2>
                        <p className="text-slate-500 font-medium">Powered by state-of-the-art machine learning models.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {modules.map((mod, idx) => (
                        <motion.div
                            key={mod.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            onMouseEnter={() => setHoveredModule(mod.id)}
                            onMouseLeave={() => setHoveredModule(null)}
                        >
                            <Card className="h-full cursor-pointer group hover:shadow-lg hover:border-blue-200 transition-all duration-300 relative overflow-hidden border-slate-200">
                                <CardContent className="p-8 flex flex-col h-full">
                                    <div className="mb-6 p-4 bg-slate-50 rounded-2xl w-fit group-hover:bg-blue-50 transition-colors">
                                        {mod.icon}
                                    </div>
                                    <h3 className="text-xl font-bold mb-3 text-black">{mod.title}</h3>
                                    <p className="text-slate-600 text-sm leading-relaxed mb-6 flex-grow font-medium">{mod.desc}</p>

                                    <div className="flex items-center text-xs font-bold uppercase tracking-widest text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                        Learn More <ArrowRight size={14} className="ml-2" />
                                    </div>

                                    {hoveredModule === mod.id && (
                                        <motion.div
                                            layoutId="module-bg"
                                            className="absolute inset-0 bg-blue-50/50 -z-10"
                                        />
                                    )}
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Features List */}
            <section className="py-24 px-6 border-y border-slate-100 bg-slate-50/50">
                <div className="max-w-6xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                        {[
                            { icon: <Zap size={24} />, title: 'Instant Results', desc: 'Real-time prediction scoring with high accuracy across all disease modules.' },
                            { icon: <MapPin size={24} />, title: 'Nearby Care', desc: 'Integrated with OpenStreetMap to find the best hospitals near your current city.' },
                            { icon: <FileText size={24} />, title: 'Digital Reports', desc: 'Download professional PDF medical reports of your history and share with doctors.' },
                        ].map(f => (
                            <div key={f.title} className="flex gap-5">
                                <div className="shrink-0 w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                                    {f.icon}
                                </div>
                                <div>
                                    <h4 className="text-lg font-bold mb-2 text-black">{f.title}</h4>
                                    <p className="text-slate-600 text-sm font-medium">{f.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-12 px-6 border-t border-slate-100 text-center bg-white">
                <p className="text-slate-400 text-sm font-medium">© 2026 Trichy Health Mini. Professional Diagnostic Platform. Consult a doctor for medical advice.</p>
            </footer>
        </div>
    );
};

export default LandingPage;
