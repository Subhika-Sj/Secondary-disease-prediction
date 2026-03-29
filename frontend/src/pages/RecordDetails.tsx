import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Clock, Download, Hospital as HospitalIcon, CheckCircle2, Calendar,
    Activity, AlertCircle, Info, PlusCircle, Building2, MapPin, X, MessageCircle,
    Send, ShieldCheck
} from 'lucide-react';
import { predictionService } from '../services/prediction.service';
import { aiService } from '../services/ai.service';
import { authService } from '../services/auth.service';
import { hospitalService, type HospitalResult } from '../services/hospital.service';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const RecordDetails = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [record, setRecord] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const userRole = authService.getRole();

    const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
    const [hospitalName, setHospitalName] = useState('');
    const [hospitalAddress, setHospitalAddress] = useState('');
    const [selectedHospitalId, setSelectedHospitalId] = useState<number | null>(null);
    const [availableHospitals, setAvailableHospitals] = useState<HospitalResult[]>([]);
    const [attaching, setAttaching] = useState(false);
    const [attachError, setAttachError] = useState('');
    const [loadingHospitals, setLoadingHospitals] = useState(false);

    const [isChatOpen, setIsChatOpen] = useState(false);
    const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
    const [chatInput, setChatInput] = useState('');
    const [sendingChat, setSendingChat] = useState(false);

    const [isVerifying, setIsVerifying] = useState(false);
    const [feedbackIsCorrect, setFeedbackIsCorrect] = useState<boolean | null>(null);
    const [feedbackLabel, setFeedbackLabel] = useState('');
    const [feedbackComments, setFeedbackComments] = useState('');
    const [submittingFeedback, setSubmittingFeedback] = useState(false);

    const fetchRecordDetails = async () => {
        if (!id) return;
        try { setLoading(true); setError(null); setRecord(await predictionService.getRecordDetails(id)); }
        catch (err: any) {
            console.error('Failed to load record details', err);
            if (err.response?.status === 404) setError('Record not found or you do not have access.');
            else if (err.response?.status === 401) setError('Session expired. Please log in again.');
            else setError('Failed to load record details. Please try again later.');
        } finally { setLoading(false); }
    };

    useEffect(() => { fetchRecordDetails(); fetchHospitals(); }, [id]);

    const fetchHospitals = async () => {
        try { setLoadingHospitals(true); setAvailableHospitals(await hospitalService.listHospitals()); } catch (err) { console.error(err); } finally { setLoadingHospitals(false); }
    };

    const handleDownloadPDF = async () => { if (!id) return; try { await predictionService.downloadPDF(Number(id)); } catch (e) { console.error(e); } };

    const handleAttachHospital = async (e: React.FormEvent) => {
        e.preventDefault(); if (!id) return;
        try { setAttaching(true); setAttachError(''); await predictionService.attachHospital(Number(id), { name: hospitalName, address: hospitalAddress }); setIsAttachModalOpen(false); await fetchRecordDetails(); }
        catch (err: any) { setAttachError(err.response?.data?.detail || 'Failed to attach hospital.'); } finally { setAttaching(false); }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault(); if (!chatInput.trim() || !id || sendingChat) return;
        const userMsg = chatInput; setChatInput(''); setMessages(prev => [...prev, { role: 'user', content: userMsg }]); setSendingChat(true);
        try { const resp = await aiService.chatWithRecord(Number(id), userMsg); setMessages(prev => [...prev, { role: 'assistant', content: resp.response }]); }
        catch { setMessages(prev => [...prev, { role: 'assistant', content: "I'm sorry, I'm having trouble connecting to the medical assistant service right now." }]); }
        finally { setSendingChat(false); }
    };

    const handleSubmitFeedback = async (e: React.FormEvent) => {
        e.preventDefault(); if (feedbackIsCorrect === null || !id) return;
        try { setSubmittingFeedback(true); await predictionService.submitFeedback(Number(id), { is_correct: feedbackIsCorrect, correct_label: feedbackLabel, comments: feedbackComments }); setIsVerifying(false); await fetchRecordDetails(); alert('Clinical validation submitted successfully.'); }
        catch { alert('Failed to submit validation.'); } finally { setSubmittingFeedback(false); }
    };

    if (loading) return (
        <div className="py-20 flex justify-center items-center">
            <div className="flex flex-col items-center text-blue-600 font-bold uppercase tracking-widest gap-4"><Clock className="animate-spin" size={32} />Loading Record Details...</div>
        </div>
    );

    if (error || !record) return (
        <div className="py-12 px-8 max-w-5xl mx-auto">
            <Button variant="ghost" onClick={() => navigate('/records')} className="font-bold mb-8 gap-2 text-slate-500 hover:text-black"><ArrowLeft size={20} /> Back to Archives</Button>
            <div className="bg-red-50 border-2 border-red-200 p-12 rounded-3xl text-center">
                <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
                <h2 className="text-2xl font-black text-red-900 mb-2">Error Loading Record</h2>
                <p className="text-red-700 font-medium">{error || 'Unknown error occurred'}</p>
            </div>
        </div>
    );

    let parsedResponse = record.response_json || {};
    if (typeof parsedResponse === 'string') { try { parsedResponse = JSON.parse(parsedResponse); } catch { } }
    let parsedRequest = record.request_json || {};
    if (typeof parsedRequest === 'string') { try { parsedRequest = JSON.parse(parsedRequest); } catch { } }
    const formatKeyLabel = (key: string) => key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    return (
        <div className="py-12 px-8 max-w-5xl mx-auto">
            <Button variant="ghost" onClick={() => navigate('/records')} className="font-bold mb-8 gap-2 text-slate-500 hover:text-black"><ArrowLeft size={20} /> Back to Archives</Button>

            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-8 border-b border-slate-200">
                <div>
                    <div className="flex items-center gap-3 mb-3">
                        <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs font-black uppercase tracking-widest">{record.disease_type}</Badge>
                        {record.hospital_verified ? (
                            <Badge className="bg-green-50 text-green-700 border-green-100 text-xs font-black uppercase gap-1"><CheckCircle2 size={12} /> Hospital Verified</Badge>
                        ) : (
                            <Badge variant="outline" className="text-slate-500 text-xs font-black uppercase">Hospital Unverified</Badge>
                        )}
                        {record.is_clinically_verified && (
                            <Badge className="bg-blue-50 text-blue-700 border-blue-100 text-xs font-black uppercase gap-1"><ShieldCheck size={12} /> Clinician Verified</Badge>
                        )}
                    </div>
                    <h1 className="text-4xl font-extrabold text-black mb-2 capitalize">{record.disease_type} Assessment Report</h1>
                    <p className="flex items-center gap-2 text-slate-500 font-semibold"><Calendar size={18} /> {new Date(record.created_at).toLocaleString()}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    {!record.hospital_verified && (
                        <Button variant="outline" onClick={() => { setHospitalName(''); setHospitalAddress(''); setAttachError(''); setIsAttachModalOpen(true); }} className="gap-2 font-bold border-slate-200 hover:border-blue-500 hover:text-blue-600">
                            <PlusCircle size={18} /> Attach Hospital
                        </Button>
                    )}
                    <Button onClick={handleDownloadPDF} className="bg-blue-600 hover:bg-blue-700 font-bold gap-2 shadow-md"><Download size={18} /> Download PDF</Button>
                </div>
            </header>

            {/* AI Chat FAB */}
            {userRole === 'user' && (
                <button onClick={() => setIsChatOpen(true)} className="fixed bottom-8 right-8 w-16 h-16 bg-blue-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:bg-blue-700 transition-all z-40 hover:scale-110 active:scale-95"><MessageCircle size={28} /></button>
            )}

            <AnimatePresence>
                {isChatOpen && userRole === 'user' && (
                    <motion.div initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.95 }} className="fixed bottom-28 right-8 w-full max-w-md h-[500px] bg-white rounded-3xl shadow-2xl z-50 border border-slate-100 flex flex-col overflow-hidden">
                        <header className="bg-blue-600 p-5 flex items-center justify-between text-white">
                            <div className="flex items-center gap-3"><div className="p-2 bg-white/20 rounded-lg"><Activity size={20} /></div><div><h3 className="font-bold">Health Assistant</h3><p className="text-[10px] font-bold uppercase tracking-widest opacity-80">AI Powered Guidance</p></div></div>
                            <button onClick={() => setIsChatOpen(false)} className="p-2 hover:bg-white/10 rounded-full"><X size={20} /></button>
                        </header>
                        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
                            {messages.length === 0 && (
                                <div className="text-center py-10 px-4">
                                    <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4"><MessageCircle size={32} /></div>
                                    <p className="text-slate-500 font-bold">Ask me anything about your <span className="text-blue-600">{record.disease_type}</span> report.</p>
                                    <p className="text-xs text-slate-400 mt-2 italic px-4">"What do these results mean?"<br />"What lifestyle changes should I make?"</p>
                                </div>
                            )}
                            {messages.map((msg, i) => (
                                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[85%] p-4 rounded-2xl text-sm font-medium shadow-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'}`}>{msg.content}</div>
                                </div>
                            ))}
                            {sendingChat && (<div className="flex justify-start"><div className="bg-white border border-slate-100 p-4 rounded-2xl rounded-tl-none flex gap-2 items-center"><div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" /><div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]" /><div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]" /></div></div>)}
                        </div>
                        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-100 flex gap-2">
                            <Input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask a question..." className="flex-1 bg-slate-50 border-slate-200 h-11" disabled={sendingChat} />
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700 h-11 px-4" disabled={!chatInput.trim() || sendingChat}><Send size={20} /></Button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                {/* Assessment Results */}
                <Card className="border-slate-100 shadow-sm w-full">
                    <CardContent className="p-8">
                        <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-3"><Activity className="text-blue-500" /> Assessment Results</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {Object.entries(parsedResponse).map(([key, value]) => {
                                if (['guidance', 'guidance_text', 'recommendations', 'notes', 'doctor', 'secondary_risk'].includes(key)) return null;
                                if (typeof value === 'object' && value !== null) {
                                    const valObj = value as Record<string, any>;
                                    return (
                                        <div key={key} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2">
                                            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2 border-b border-slate-200 pb-2">{formatKeyLabel(key)}</p>
                                            {typeof valObj.level !== 'undefined' && (<div><p className="text-xs text-slate-500 font-bold uppercase">Risk Level</p><p className={`text-xl font-black ${valObj.level === 'High' ? 'text-red-600' : valObj.level === 'Medium' || valObj.level === 'Moderate' ? 'text-yellow-600' : 'text-green-600'}`}>{valObj.level}</p></div>)}
                                            {typeof valObj.score !== 'undefined' && (<div><p className="text-xs text-slate-500 font-bold uppercase mt-2">Severity Score</p><p className="text-md font-bold text-slate-800">{(Number(valObj.score) * 100).toFixed(1)}%</p></div>)}
                                            {typeof valObj.level === 'undefined' && Object.entries(valObj).slice(0, 3).map(([k, v]) => (<div key={k} className="text-sm"><span className="font-semibold text-slate-500">{formatKeyLabel(k)}:</span> {String(v)}</div>))}
                                        </div>
                                    );
                                }
                                if (typeof value === 'string' || typeof value === 'number') {
                                    return (
                                        <div key={key} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col justify-center">
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{formatKeyLabel(key)}</p>
                                            <p className={`text-xl font-black ${key === 'level' ? (value === 'High' ? 'text-red-600' : value === 'Medium' ? 'text-yellow-600' : 'text-green-600') : 'text-slate-800'} capitalize`}>{String(value)}</p>
                                        </div>
                                    );
                                }
                                return null;
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Patient Presentation */}
                <Card className="border-slate-100 shadow-sm w-full">
                    <CardContent className="p-8">
                        <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-3"><Info className="text-blue-500" size={24} /> Patient Presentation</h2>
                        <div className="flex flex-col gap-6">
                            {Object.entries(parsedRequest).map(([sectionKey, sectionValue]) => {
                                if (['_id', 'user_id', 'timestamp'].includes(sectionKey)) return null;
                                if (typeof sectionValue === 'object' && sectionValue !== null && !Array.isArray(sectionValue)) {
                                    return (
                                        <div key={sectionKey} className="space-y-3">
                                            <h3 className="text-sm font-black text-blue-600 uppercase tracking-widest border-b border-blue-50 pb-2">{formatKeyLabel(sectionKey)}</h3>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 pl-2">
                                                {Object.entries(sectionValue).map(([k, v]) => (<div key={k} className="flex justify-between items-center border-b border-slate-50 pb-2"><span className="text-xs font-bold text-slate-500 uppercase">{formatKeyLabel(k)}</span><span className="text-xs font-black text-slate-900 bg-slate-50 px-2 py-1 rounded-md">{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</span></div>))}
                                            </div>
                                        </div>
                                    );
                                }
                                return (
                                    <div key={sectionKey} className="flex justify-between items-center border-b border-slate-50 pb-3">
                                        <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">{formatKeyLabel(sectionKey)}</span>
                                        <span className="text-sm font-black text-slate-900 bg-slate-50 px-3 py-1 rounded-lg">{typeof sectionValue === 'boolean' ? (sectionValue ? 'Yes' : 'No') : String(sectionValue)}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Hospital Link */}
                <Card className={`w-full ${record.hospital_verified ? 'bg-green-50 border-green-200' : 'border-slate-100 shadow-sm'}`}>
                    <CardContent className="p-8">
                        <div className="flex items-center gap-3 mb-6">
                            <div className={`p-3 rounded-xl ${record.hospital_verified ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}><HospitalIcon size={24} /></div>
                            <h2 className="text-2xl font-black text-slate-800">Hospital Link</h2>
                        </div>
                        {record.hospital_verified ? (
                            <div><p className="text-sm font-bold text-green-800 mb-1">Successfully Verified</p><p className="text-xl font-black text-black">{record.hospital_name}</p></div>
                        ) : record.hospital_name ? (
                            <div><p className="text-sm font-bold text-slate-500 mb-1">Pending Verification</p><p className="text-xl font-black text-slate-800">{record.hospital_name}</p></div>
                        ) : (
                            <div>
                                <p className="text-sm font-medium text-slate-500 mb-6">No medical facility is currently linked to this record.</p>
                                <Button variant="outline" onClick={() => { setHospitalName(''); setHospitalAddress(''); setAttachError(''); setIsAttachModalOpen(true); }} className="w-full font-bold border-slate-200 hover:border-blue-500 hover:text-blue-600 gap-2">
                                    <PlusCircle size={20} /> Attach Hospital
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Guidance */}
                {(parsedResponse.guidance || parsedResponse.guidance_text || parsedResponse.recommendations || parsedResponse.notes) && (
                    <section className="bg-white border border-slate-100 shadow-sm rounded-3xl p-8 w-full md:col-span-1 lg:col-span-2">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-100">
                            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3"><Info className="text-blue-500" /> Clinical Guidance</h2>
                        </div>
                        <div className="space-y-6">
                            {Object.values(parsedResponse).map((val: any) => val?.ml_result?.secondary_decision && (
                                <div key="decision" className="mb-6 p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between shadow-sm">
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Clinical Classification</p>
                                        <h4 className="text-2xl font-black text-blue-600">{val.ml_result.secondary_decision}</h4>
                                    </div>
                                    <div className="bg-white p-3 rounded-xl border border-slate-100 text-blue-500 shadow-sm">
                                        <ShieldCheck size={32} />
                                    </div>
                                </div>
                            ))}

                            <div className="prose prose-blue max-w-none text-slate-700 font-medium space-y-4">
                                {parsedResponse.guidance_text && <p>{parsedResponse.guidance_text}</p>}
                                {parsedResponse.recommendations && <p>{parsedResponse.recommendations}</p>}
                                {parsedResponse.notes && <p>{parsedResponse.notes}</p>}
                                {parsedResponse.guidance && typeof parsedResponse.guidance === 'object' && (
                                    <div className="space-y-4">
                                        {parsedResponse.guidance.mode === 'ollama_local' && parsedResponse.guidance.text && (<div className="whitespace-pre-wrap font-medium">{parsedResponse.guidance.text}</div>)}
                                        {parsedResponse.guidance.emergency_warning && (<div className="p-4 bg-red-100 text-red-800 rounded-xl border border-red-200 flex gap-3 mt-4"><AlertCircle className="shrink-0 mt-0.5" size={20} /><p className="m-0 font-bold">{parsedResponse.guidance.emergency_warning}</p></div>)}
                                        {parsedResponse.guidance.general_tips && Array.isArray(parsedResponse.guidance.general_tips) && (<ul className="list-disc pl-5 space-y-2 mt-4">{parsedResponse.guidance.general_tips.map((tip: string, i: number) => (<li key={i}>{tip}</li>))}</ul>)}
                                        {parsedResponse.guidance.disclaimer && (<p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-6 m-0 border-t border-slate-100 pt-4">* {parsedResponse.guidance.disclaimer}</p>)}
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {/* Doctor Recommendations */}
                {parsedResponse.doctor && parsedResponse.doctor.specialists && Array.isArray(parsedResponse.doctor.specialists) && parsedResponse.doctor.specialists.length > 0 && (
                    <section className="bg-purple-50 rounded-3xl p-8 border border-purple-100 w-full">
                        <h2 className="text-xl font-bold text-purple-900 mb-4 flex items-center gap-2"><Building2 size={20} className="text-purple-500" /> Recommended Specialists</h2>
                        <div className="flex flex-wrap gap-3">{parsedResponse.doctor.specialists.map((specialist: string, idx: number) => (<Badge key={idx} className="bg-white text-purple-800 border-purple-200 font-bold shadow-sm px-4 py-2">{specialist}</Badge>))}</div>
                    </section>
                )}

                {/* Secondary Risk */}
                {parsedResponse.secondary_risk && typeof parsedResponse.secondary_risk === 'object' && (
                    <section className="bg-orange-50 rounded-3xl p-8 border border-orange-100 w-full">
                        <h2 className="text-xl font-bold text-orange-900 mb-4 flex items-center gap-2"><AlertCircle size={20} className="text-orange-500" /> Secondary Risk Factors</h2>
                        <div className="flex flex-wrap gap-4">{Object.entries(parsedResponse.secondary_risk).map(([key, val]) => (<div key={key} className="bg-white p-3 px-5 rounded-xl border border-orange-200"><span className="text-orange-800 font-bold mr-2">{formatKeyLabel(key)}:</span><span className="text-orange-900 font-black">{String(val)}</span></div>))}</div>
                    </section>
                )}

                {/* Clinician Validation */}
                {authService.getRole() === 'doctor' && (
                    <Card className="border-2 border-slate-200 w-full md:col-span-1 lg:col-span-2 shadow-sm">
                        <CardContent className="p-10">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3"><ShieldCheck className="text-emerald-600" size={28} /> Clinical Validation</h2>
                                    <p className="text-slate-600 font-semibold mt-1">Verify or correct the AI diagnostic results based on your professional judgment.</p>
                                </div>
                                {!isVerifying && (
                                    <Button onClick={() => setIsVerifying(true)} className="bg-blue-600 hover:bg-blue-700 font-black gap-2 shadow-lg shadow-blue-100 px-8 py-4"><CheckCircle2 size={18} /> Verify Result</Button>
                                )}
                            </div>

                            {isVerifying ? (
                                <form onSubmit={handleSubmitFeedback} className="space-y-8">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-4">
                                            <p className="text-xs font-black text-slate-700 uppercase tracking-widest">Assessment Accuracy</p>
                                            <div className="flex gap-4">
                                                <button type="button" onClick={() => setFeedbackIsCorrect(true)} className={`flex-1 py-5 rounded-3xl font-black border-2 transition-all flex flex-col items-center gap-2 ${feedbackIsCorrect === true ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-300'}`}>
                                                    <CheckCircle2 size={24} className={feedbackIsCorrect === true ? 'text-emerald-600' : 'text-slate-400'} /> Yes, Correct
                                                </button>
                                                <button type="button" onClick={() => setFeedbackIsCorrect(false)} className={`flex-1 py-5 rounded-3xl font-black border-2 transition-all flex flex-col items-center gap-2 ${feedbackIsCorrect === false ? 'bg-rose-50 border-rose-500 text-rose-900' : 'bg-white border-slate-200 text-slate-600 hover:border-rose-300'}`}>
                                                    <X size={24} className={feedbackIsCorrect === false ? 'text-rose-600' : 'text-slate-400'} /> No, Incorrect
                                                </button>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <Label className="text-xs font-black text-slate-700 uppercase tracking-widest">Clinician Correction (Optional)</Label>
                                            <Input value={feedbackLabel} onChange={(e) => setFeedbackLabel(e.target.value)} className="bg-slate-50 border-slate-200 h-14 rounded-3xl px-6 font-bold" placeholder="e.g. Type 2 Diabetes" />
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <Label className="text-xs font-black text-slate-700 uppercase tracking-widest">Detailed Clinical Observations</Label>
                                        <textarea value={feedbackComments} onChange={(e) => setFeedbackComments(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-200 rounded-3xl px-6 py-5 text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white outline-none transition-all min-h-[140px] font-medium" placeholder="Explain the reasoning for your assessment..." />
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                                        <Button type="button" variant="outline" onClick={() => setIsVerifying(false)} className="py-5 px-10 border-2 border-slate-200 rounded-3xl font-black">Dismiss</Button>
                                        <Button type="submit" disabled={feedbackIsCorrect === null || submittingFeedback} className={`flex-grow py-5 rounded-3xl font-black shadow-xl ${feedbackIsCorrect === null ? 'bg-slate-300' : 'bg-blue-600 hover:bg-blue-700'}`}>
                                            {submittingFeedback ? 'Processing...' : 'Submit Final Validation'}
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <div className="p-10 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col md:flex-row items-center gap-8 group">
                                    <div className="w-20 h-20 rounded-3xl bg-white border border-slate-200 flex items-center justify-center text-blue-500 shrink-0 shadow-sm group-hover:scale-105 transition-transform"><ShieldCheck size={40} /></div>
                                    <div><h4 className="text-xl font-black mb-1">Clinical Queue</h4><p className="text-slate-500 font-medium leading-relaxed">This record is currently in the validation queue. As a verified clinician, your confirmation is required to finalize this diagnostic result.</p></div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Attach Hospital Modal */}
            <AnimatePresence>
                {isAttachModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
                            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <div><h2 className="text-xl font-black text-slate-800">Attach Hospital</h2><p className="text-sm font-medium text-slate-500 mt-1">Link a medical facility to this record</p></div>
                                <button onClick={() => setIsAttachModalOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"><X size={20} /></button>
                            </div>
                            <div className="p-8">
                                <form onSubmit={handleAttachHospital} className="space-y-5">
                                    {attachError && <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium">{attachError}</div>}
                                    <div className="space-y-4">
                                        <div>
                                            <Label className="font-bold text-slate-700 mb-2">Select Hospital <span className="text-red-500">*</span></Label>
                                            <div className="relative">
                                                <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                <select required value={selectedHospitalId || ''} onChange={(e) => { const val = e.target.value; if (val === '') { setSelectedHospitalId(null); setHospitalName(''); setHospitalAddress(''); } else { const nid = Number(val); const h = availableHospitals.find(h => h.hospital_id === nid || (h as any).id === nid); if (h) { setSelectedHospitalId(nid); setHospitalName(h.name); setHospitalAddress(h.address); } } }} className="w-full pl-11 pr-10 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-900 font-bold focus:border-blue-500 focus:bg-white outline-none transition-all appearance-none" disabled={loadingHospitals}>
                                                    <option value="">{loadingHospitals ? 'Loading facilities...' : '-- Choose a facility --'}</option>
                                                    {availableHospitals.map(h => (<option key={h.hospital_id || (h as any).id} value={h.hospital_id || (h as any).id}>{h.name} {h.city ? `(${h.city})` : ''}</option>))}
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">{loadingHospitals ? <Clock className="animate-spin" size={16} /> : <PlusCircle size={16} />}</div>
                                            </div>
                                        </div>
                                        {hospitalName && (
                                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-blue-50 border border-blue-100 rounded-2xl">
                                                <div className="flex items-start gap-3"><MapPin className="text-blue-500 mt-0.5" size={16} /><div><p className="text-xs font-black text-blue-800 uppercase tracking-wider mb-1">Selected Location</p><p className="text-sm font-bold text-blue-900">{hospitalName}</p><p className="text-xs font-medium text-blue-700/70 mt-0.5">{hospitalAddress}</p></div></div>
                                            </motion.div>
                                        )}
                                        {!selectedHospitalId && (
                                            <div className="text-center py-4 border-2 border-dashed border-slate-100 rounded-2xl">
                                                <p className="text-xs font-bold text-slate-400">Or type details manually</p>
                                                <div className="mt-4 px-4 space-y-4 text-left">
                                                    <Input value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} className="bg-slate-50 border-slate-200 h-10" placeholder="Hospital Name" />
                                                    <textarea value={hospitalAddress} onChange={(e) => setHospitalAddress(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm min-h-[60px]" placeholder="Address" />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="pt-4 flex gap-3">
                                        <Button type="button" variant="outline" onClick={() => setIsAttachModalOpen(false)} disabled={attaching} className="flex-1 py-4 border-2 border-slate-100 font-black rounded-2xl">Cancel</Button>
                                        <Button type="submit" disabled={attaching || !hospitalName.trim()} className="flex-1 py-4 bg-black hover:bg-slate-800 font-black rounded-2xl shadow-xl gap-2">
                                            {attaching ? <><Clock className="animate-spin" size={18} /> Linking...</> : 'Confirm Link'}
                                        </Button>
                                    </div>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default RecordDetails;
