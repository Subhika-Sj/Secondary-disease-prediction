import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
    MapPin, ArrowLeft, Download, AlertTriangle,
    CheckCircle, ChevronRight, Info, Loader, ShieldCheck, Zap
} from 'lucide-react';
import { predictionService } from '../services/prediction.service';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const ResultsPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { result: rawResult, module: selectedModule } = location.state || {};
    const [downloading, setDownloading] = useState(false);

    // Normalize result: if it's an individual prediction, wrap it in the expected key
    const result = (rawResult && selectedModule && selectedModule !== 'unified' && !rawResult[selectedModule])
        ? { ...rawResult, [selectedModule]: { score: rawResult.score, level: rawResult.level, ml_result: rawResult.ml_result, ai_guidance: rawResult.ai_guidance } }
        : rawResult;

    if (!result) {
        return (
            <div className="p-20 text-center">
                <Link to="/predict"><Button className="bg-blue-600 hover:bg-blue-700 font-bold">Go to Prediction</Button></Link>
            </div>
        );
    }

    const handleDownload = async () => {
        if (!result.db_id) return;
        setDownloading(true);
        try { await predictionService.downloadPDF(result.db_id); } catch (err) { console.error('Download failed', err); } finally { setDownloading(false); }
    };

    const modulesToShow = ['diabetes', 'heart', 'stroke', 'parkinson'];

    // Map raw feature names to clinical labels
    const featureNameMap: Record<string, string> = {
        // Diabetes Features
        'DiabetesPedigreeFunction': 'Diabetes Pedigree Function',
        'SkinThickness': 'Skin Thickness',
        'BloodPressure': 'Blood Pressure',
        'BMI': 'Body Mass Index (BMI)',
        'Glucose': 'Blood Glucose',
        'Age': 'Age',
        'Pregnancies': 'Pregnancies',
        'Insulin': 'Insulin',
        // Heart Features
        'ca': 'Major Vessels',
        'cp': 'Chest Pain Type',
        'exang': 'Exercise Angina',
        'sex': 'Gender',
        'slope': 'ST Slope',
        'oldpeak': 'ST Depression',
        'fbs': 'Fasting Blood Sugar',
        'thalach': 'Max Heart Rate',
        'age': 'Age',
        'trestbps': 'Resting BP',
        'chol': 'Cholesterol',
        'restecg': 'Resting ECG',
        'thal': 'Thalassemia',
        'bp_sys': 'Systolic BP',
        'bp_dia': 'Diastolic BP',
        'ldl': 'LDL Cholesterol',
        // Parkinson Features
        'MDVP:Fo(Hz)': 'Fundamental Freq',
        'MDVP:Fhi(Hz)': 'Max Pitch Freq',
        'MDVP:Flo(Hz)': 'Min Pitch Freq',
        'MDVP:Jitter(%)': 'Jitter (%)',
        'MDVP:Jitter(Abs)': 'Jitter (Abs)',
        'MDVP:RAP': 'Jitter RAP',
        'MDVP:PPQ': 'Jitter PPQ',
        'Jitter:DDP': 'Jitter DDP',
        'MDVP:Shimmer': 'Shimmer',
        'MDVP:Shimmer(dB)': 'Shimmer (dB)',
        'Shimmer:APQ3': 'Shimmer APQ3',
        'Shimmer:APQ5': 'Shimmer APQ5',
        'MDVP:APQ': 'Shimmer APQ',
        'Shimmer:DDA': 'Shimmer DDA',
        'spread1': 'Nonlinear Freq 1',
        'spread2': 'Nonlinear Freq 2',
        'D2': 'Correlation Dim',
        'PPE': 'Pitch Period Entropy',
        'RPDE': 'Nonlinear Complexity',
        'DFA': 'Fractal Scaling',
        'NHR': 'Noise-to-Harmonics',
        'HNR': 'Harmonics-to-Noise',
    };

    // Helper to render AI Guidance Sections
    const renderAiSection = (title: string, data: any, icon: React.ReactNode, secondaryDecision?: string, secondaryProbability?: number) => {
        if (!data && !secondaryDecision) return null;

        const renderValue = (val: any): React.ReactNode => {
            if (val === null || val === undefined) return null;
            if (typeof val === 'string') return val;
            if (typeof val === 'number') return val.toString();

            if (Array.isArray(val)) {
                return (
                    <ul className="space-y-2 w-full">
                        {val.map((item: any, i: number) => (
                            <li key={i} className="flex items-start gap-3">
                                {typeof item === 'object' ? (
                                    <div className="w-full">{renderValue(item)}</div>
                                ) : (
                                    <>
                                        <div className="mt-2 shrink-0 w-1.5 h-1.5 rounded-full bg-blue-500" />
                                        <span className="text-slate-700 font-medium leading-relaxed">{renderValue(item)}</span>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                );
            }

            if (typeof val === 'object') {
                return (
                    <div className="space-y-4 p-4 bg-slate-50/50 rounded-xl border border-slate-100 w-full">
                        {Object.entries(val).map(([k, value]: [string, any]) => (
                            <div key={k} className="space-y-1">
                                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">{k.replace(/_/g, ' ')}</p>
                                {k === 'medicines_used' && Array.isArray(value) ? (
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {value.map((med: string, i: number) => (
                                            <span key={i} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                                💊 {med}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-slate-700 font-semibold leading-relaxed">
                                        {renderValue(value)}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                );
            }
            return String(val);
        };

        return (
            <Card className="bg-white border-slate-100 shadow-sm overflow-hidden h-full">
                <CardContent className="p-8">
                    <h4 className="text-xl font-bold mb-6 flex items-center gap-3 text-black">
                        {icon} {title}
                    </h4>
                    <div className="space-y-4">
                        {secondaryDecision && (
                            <div className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Clinical Classification</p>
                                    <h4 className="text-lg font-black text-blue-600 flex items-center gap-2 flex-wrap">
                                        {secondaryDecision}
                                        {secondaryProbability !== undefined && (
                                            <span className="text-sm font-bold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                                                {(secondaryProbability * 100).toFixed(1)}%
                                            </span>
                                        )}
                                    </h4>
                                </div>
                                <ShieldCheck className="text-blue-500/20" size={24} />
                            </div>
                        )}
                        {renderValue(data)}
                    </div>
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <Button variant="ghost" onClick={() => navigate('/predict')} className="text-slate-500 hover:text-black mb-10 font-bold text-sm gap-2">
                <ArrowLeft size={20} /> NEW ANALYSIS
            </Button>

            <header className="mb-12">
                <h1 className="text-4xl font-extrabold text-black mb-2">Diagnostic Results</h1>
                <p className="text-slate-500 font-medium">Detailed clinical risk assessment based on AI modeling.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Risk Scores & SHAP */}
                <div className="lg:col-span-2 space-y-8">
                    <Card className="border-slate-200 shadow-sm">
                        <CardContent className="p-10">
                            <h3 className="text-2xl font-bold mb-8 text-black border-b border-slate-100 pb-4">Clinical Findings</h3>
                            <div className="space-y-12">
                                {modulesToShow.map(key => result[key] && (
                                    <div key={key} className="space-y-8">
                                        {/* Risk badge row */}
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-blue-200 transition-all">
                                            <div className="flex items-center gap-5">
                                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-sm uppercase ${result[key].level.toLowerCase() === 'high' ? 'bg-red-50 text-red-700' : result[key].level.toLowerCase() === 'medium' ? 'bg-orange-50 text-orange-700' : 'bg-green-50 text-green-700'}`}>
                                                    {key.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="font-extrabold text-black capitalize text-lg">{key} Risk Level</p>
                                                    <div className="flex items-center gap-3 mt-1">
                                                        <div className="h-2 w-32 bg-slate-200 rounded-full overflow-hidden">
                                                            <div className={`h-full rounded-full ${result[key].level.toLowerCase() === 'high' ? 'bg-red-500' : result[key].level.toLowerCase() === 'medium' ? 'bg-orange-500' : 'bg-green-500'}`} style={{ width: `${result[key].score * 100}%` }} />
                                                        </div>
                                                        <span className="text-xs font-bold text-slate-500">{(result[key].score * 100).toFixed(0)}% Confidence</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <Badge className={`px-6 py-3 text-sm font-extrabold gap-2 ${result[key].level.toLowerCase() === 'high' ? 'bg-red-50 border-red-100 text-red-700' : result[key].level.toLowerCase() === 'medium' ? 'bg-orange-50 border-orange-100 text-orange-700' : 'bg-green-50 border-green-100 text-green-700'}`}>
                                                {result[key].level.toLowerCase() === 'high' ? <AlertTriangle size={18} /> : <CheckCircle size={18} />}
                                                {result[key].level.toUpperCase()} RISK
                                            </Badge>
                                        </div>

                                        {/* SHAP Explainability UI */}
                                        {result[key].ml_result?.shap_top_features && (
                                            <div className="space-y-6">
                                                <div className="space-y-4">
                                                    <h4 className="text-lg font-bold text-black flex items-center gap-2">
                                                        <Zap size={20} className="text-blue-600" /> Key Impact Factors
                                                    </h4>
                                                    <div className="space-y-3">
                                                        {result[key].ml_result.shap_top_features.map((feat: any, i: number) => {
                                                            const displayFeature = featureNameMap[feat.feature] || feat.feature;
                                                            return (
                                                                <div key={i} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm">
                                                                    <span className="text-sm font-bold text-slate-600 uppercase tracking-tight">{displayFeature}</span>
                                                                    <div className={`text-xs font-bold px-2 py-1 rounded-md ${feat.impact > 0 ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                                                                        {feat.impact > 0 ? '+' : ''}{feat.impact.toFixed(3)}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                {/* Factor Analysis Table (Replacing SHAP plot) */}
                                                {result[key].ai_guidance?.factor_analysis_table && (
                                                    <div className="space-y-4">
                                                        <h4 className="text-lg font-bold text-black flex items-center gap-2">
                                                            <Zap size={20} className="text-blue-600" /> Parameter Analysis
                                                        </h4>
                                                        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
                                                            <table className="w-full text-left text-sm">
                                                                <thead className="bg-slate-50 border-b border-slate-100">
                                                                    <tr>
                                                                        <th className="p-4 font-extrabold text-slate-700 uppercase tracking-tight">Parameter</th>
                                                                        <th className="p-4 font-extrabold text-slate-700 uppercase tracking-tight">Normal Range</th>
                                                                        <th className="p-4 font-extrabold text-slate-700 uppercase tracking-tight">Primary Impact</th>
                                                                        <th className="p-4 font-extrabold text-slate-700 uppercase tracking-tight">Secondary Impact</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody className="divide-y divide-slate-100">
                                                                    {result[key].ai_guidance.factor_analysis_table.map((row: any, idx: number) => (
                                                                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                                                            <td className="p-4 font-bold text-slate-800">{row.parameter}</td>
                                                                            <td className="p-4 text-slate-600 font-medium whitespace-pre-wrap">{row.normal_value}</td>
                                                                            <td className="p-4 text-red-600 font-bold whitespace-pre-wrap">{row.primary_disease_value}</td>
                                                                            <td className="p-4 text-orange-600 font-bold whitespace-pre-wrap">{row.secondary_disease_value}</td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* V2 AI Guidance UI */}
                    <div className="space-y-8">
                        <h3 className="text-2xl font-extrabold text-black px-2">Advanced AI Guidance</h3>

                        {modulesToShow.map(key => result[key]?.ai_guidance && (
                            <div key={key} className="space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {renderAiSection("Secondary AI Opinion", result[key].ai_guidance.secondary_ai_opinion, <ShieldCheck className="text-blue-600" />, result[key].ml_result?.secondary_decision, result[key].ml_result?.secondary_probability)}
                                    {renderAiSection("Precautions", result[key].ai_guidance.precautions, <AlertTriangle className="text-orange-600" />)}
                                    {renderAiSection("Medication Guidance", result[key].ai_guidance.medication_guidance, <Info className="text-green-600" />)}
                                    {renderAiSection("Lifestyle Advice", result[key].ai_guidance.personalized_lifestyle_advice, <CheckCircle className="text-indigo-600" />)}
                                    {renderAiSection("Doctor Specialists", result[key].ai_guidance.doctor_specialists, <MapPin className="text-red-600" />)}
                                    {renderAiSection("Scenario Forecast", result[key].ai_guidance.scenario_forecast, <Loader className="text-slate-600" />)}
                                    {renderAiSection("Emergency Prep", result[key].ai_guidance.first_aid_and_emergency_prep, <AlertTriangle className="text-red-600" />)}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Legacy Guidance (Fallback) */}
                    {
                        Object.values(result).every((v: any) => !v?.ai_guidance) && result.guidance && (
                            <Card className="bg-slate-50 border-slate-100 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none text-blue-600">
                                    <ShieldCheck size={120} />
                                </div>
                                <CardContent className="p-10">
                                    <h3 className="text-2xl font-extrabold mb-6 flex items-center gap-3 text-black">
                                        <Info size={24} className="text-blue-600" /> Professional Guidance
                                    </h3>
                                    {result.guidance?.disclaimer && (
                                        <p className="text-slate-500 text-sm font-medium mb-8 pb-6 border-b border-slate-200 leading-relaxed italic">{result.guidance.disclaimer}</p>
                                    )}
                                    <div className="space-y-6 mb-8 relative z-10">
                                        {result.guidance?.general_tips?.length > 0 ? (
                                            <ul className="space-y-3">
                                                {result.guidance.general_tips.map((tip: string, i: number) => (
                                                    <li key={i} className="flex items-start gap-3">
                                                        <div className="mt-2 shrink-0 w-1.5 h-1.5 rounded-full bg-blue-500" />
                                                        <span className="text-slate-700 font-medium leading-relaxed">{tip}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : result.guidance?.text ? (
                                            <div className="text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">{result.guidance.text}</div>
                                        ) : (
                                            <p className="text-slate-600 leading-relaxed font-medium mb-8">Based on your risk profiles, we recommend consulting with the following specialists.</p>
                                        )}
                                    </div>
                                    {result.guidance?.emergency_warning && (
                                        <Card className="mb-8 bg-red-50 border-red-100">
                                            <CardContent className="p-5 flex items-start gap-4">
                                                <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={24} />
                                                <div>
                                                    <h4 className="text-red-800 font-extrabold mb-1">Emergency Warning</h4>
                                                    <p className="text-red-700 text-sm font-medium leading-relaxed">{result.guidance.emergency_warning}</p>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    )}
                                    <div className="flex flex-wrap gap-4 mt-8 pt-6 border-t border-slate-200 relative z-10">
                                        <span className="text-slate-500 font-bold text-sm uppercase tracking-wide flex items-center w-full mb-2">Recommended Specialists:</span>
                                        {result.doctor?.specialists?.map((s: string) => (
                                            <Badge key={s} variant="outline" className="px-5 py-2 border-slate-200 text-slate-800 font-extrabold shadow-sm bg-white">{s}</Badge>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )
                    }
                </div>

                {/* Actions Sidebar */}
                <div className="space-y-8">
                    <div className="bg-blue-600 p-8 rounded-3xl text-white shadow-lg shadow-blue-200">
                        <h4 className="text-xl font-bold mb-4">Finalize Record</h4>
                        <p className="text-blue-100 text-sm font-medium mb-8 leading-relaxed">Download your clinical analysis as a verified PDF and find the nearest hospital for consultation.</p>
                        <Button variant="secondary" onClick={handleDownload} disabled={downloading || !result.db_id} className="w-full bg-white text-blue-600 font-bold py-6 mb-4 gap-2 hover:bg-blue-50 disabled:opacity-50">
                            {downloading ? <Loader size={20} className="animate-spin" /> : <><Download size={20} /> Download PDF</>}
                        </Button>
                        <Link to="/hospitals">
                            <Button variant="outline" className="w-full py-6 border-blue-500/30 bg-blue-700/50 text-white hover:bg-blue-700/70 hover:text-white font-bold gap-2">
                                <MapPin size={20} /> Locate Hospitals <ChevronRight size={18} />
                            </Button>
                        </Link>
                    </div>

                    <Card className="bg-slate-50 border-slate-100">
                        <CardContent className="p-8">
                            <h4 className="text-lg font-bold text-black mb-4">Record ID</h4>
                            <div className="p-4 bg-white border border-slate-200 rounded-2xl text-center font-mono font-bold text-slate-700 shadow-sm">
                                {result.db_id ? `#${result.db_id}` : 'NOT SAVED'}
                            </div>
                            <p className="text-xs text-slate-400 mt-4 text-center font-medium">
                                {result.db_id ? 'Use this ID for clinical verification or hospital reference.' : 'This prediction has not been saved to your clinical history.'}
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ResultsPage;
