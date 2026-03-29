import { useState } from 'react';
import { motion } from 'framer-motion';
import {
    ChevronRight, Zap, ArrowLeft, Loader, AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { predictionService } from '../services/prediction.service';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const PredictionPage = () => {
    const [selectedModule, setSelectedModule] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const modules = [
        { id: 'diabetes', title: 'Diabetes Analysis', icon: <Zap className="text-blue-600" />, color: 'from-blue-50 to-indigo-50/20' },
        { id: 'heart', title: 'Cardiovascular Analysis', icon: <Zap className="text-red-600" />, color: 'from-red-50 to-orange-50/20' },
        { id: 'parkinson', title: 'Neurological Analysis', icon: <Zap className="text-purple-600" />, color: 'from-purple-50 to-indigo-50/20' },
    ];

    const [diabetesForm, setDiabetesForm] = useState({
        Gender: 'Female', Age: 45, Height: 165, Weight: 70, Pregnancies: 2,
        Glucose: 140, BloodPressure: 80, SkinThickness: 25, Insulin: 100, DiabetesPedigreeFunction: 0.45,
        FBS: 160, HbA1c: 6.8, Cholesterol: 190, HDL: 50, LDL: 110, Triglycerides: 150,
        Creatinine: 0.9, BUN: 15, UricAcid: 5.2, UrineMicroalbumin: 20
    });
    const [heartForm, setHeartForm] = useState({
        Age: 54, Gender: 'Male', ChestPainType: 2, RestingBloodPressure: 138, Cholesterol: 240, FastingBloodSugar: 0,
        RestingECG: 1, MaxHeartRate: 150, ExerciseInducedAngina: 0, STDepression: 1.2, STSlope: 2,
        MajorVessels: 0, Thalassemia: 2, SystolicBP: 150, DiastolicBP: 95, LDL: 170
    });
    const [parkinsonForm, setParkinsonForm] = useState({
        Gender: 'Male', Age: 65, MDVP_FoHz: 119.992, MDVP_FhiHz: 157.302, MDVP_FloHz: 74.997, MDVP_Jitterpct: 0.00784, MDVP_JitterAbs: 0.00007,
        MDVP_RAP: 0.0037, MDVP_PPQ: 0.00554, Jitter_DDP: 0.01109, MDVP_Shimmer: 0.04374, MDVP_ShimmerdB: 0.426,
        Shimmer_APQ3: 0.02182, Shimmer_APQ5: 0.0313, MDVP_APQ: 0.02971, Shimmer_DDA: 0.06545, NHR: 0.02211,
        HNR: 21.033, RPDE: 0.414783, DFA: 0.815285, spread1: -4.813031, spread2: 0.266482, D2: 2.301442, PPE: 0.284654,
        motor_score: 35, mmse: 25
    });

    const handlePredict = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            let result;
            if (selectedModule === 'diabetes') {
                const heightInMeters = diabetesForm.Height / 100;
                const calculatedBmi = diabetesForm.Weight / (heightInMeters * heightInMeters);

                const payload = { ...diabetesForm, Pregnancies: diabetesForm.Gender === 'Male' ? 0 : diabetesForm.Pregnancies, BMI: parseFloat(calculatedBmi.toFixed(2)) };
                result = await predictionService.predictDiabetes(payload);
            } else if (selectedModule === 'heart') {
                const payload = {
                    age: heartForm.Age,
                    sex: heartForm.Gender === 'Male' ? 1 : 0,
                    cp: Number(heartForm.ChestPainType),
                    trestbps: heartForm.RestingBloodPressure,
                    chol: heartForm.Cholesterol,
                    fbs: Number(heartForm.FastingBloodSugar),
                    restecg: Number(heartForm.RestingECG),
                    thalach: heartForm.MaxHeartRate,
                    exang: Number(heartForm.ExerciseInducedAngina),
                    oldpeak: heartForm.STDepression,
                    slope: Number(heartForm.STSlope),
                    ca: Number(heartForm.MajorVessels),
                    thal: Number(heartForm.Thalassemia),
                    bp_sys: heartForm.SystolicBP,
                    bp_dia: heartForm.DiastolicBP,
                    ldl: heartForm.LDL
                };
                result = await predictionService.predictHeart(payload);
            } else if (selectedModule === 'parkinson') {
                result = await predictionService.predictParkinson(parkinsonForm);
            }
            navigate('/results', { state: { result, module: selectedModule, formData: selectedModule === 'diabetes' ? diabetesForm : selectedModule === 'heart' ? heartForm : parkinsonForm } });
        } catch (err) {
            console.error('Prediction failed', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="py-12 px-8 max-w-7xl mx-auto">
            <header className="mb-12">
                <h1 className="text-4xl font-extrabold text-black mb-2">Diagnostic Console</h1>
                <p className="text-slate-500 font-medium">Select a specialized medical module to perform clinical analysis.</p>
            </header>

            {!selectedModule ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {modules.map((mod) => (
                        <Card
                            key={mod.id}
                            onClick={() => setSelectedModule(mod.id)}
                            className={`cursor-pointer group hover:shadow-lg hover:border-blue-200 transition-all bg-gradient-to-br ${mod.color} border-slate-200`}
                        >
                            <CardContent className="p-8 flex flex-col h-full items-center justify-center text-center">
                                <div className="mb-6 p-4 bg-white shadow-sm rounded-2xl w-fit group-hover:bg-blue-50 transition-colors border border-slate-100">
                                    {mod.icon}
                                </div>
                                <h3 className="text-lg font-bold text-black group-hover:text-blue-600 transition-colors uppercase tracking-tight">{mod.title}</h3>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="max-w-4xl mx-auto">
                    <Button variant="ghost" onClick={() => setSelectedModule(null)} className="text-slate-500 hover:text-black mb-10 font-bold text-sm gap-2">
                        <ArrowLeft size={20} /> EXIT MODULE
                    </Button>

                    <Card className="border-slate-200 shadow-sm mb-12">
                        <CardContent className="p-10">
                            <div className="flex items-center gap-5 mb-10">
                                <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
                                    {modules.find(m => m.id === selectedModule)?.icon}
                                </div>
                                <div>
                                    <h2 className="text-3xl font-extrabold text-black uppercase tracking-tight">{modules.find(m => m.id === selectedModule)?.title}</h2>
                                    <p className="text-sm text-slate-500 font-medium">Input validated medical parameters for high-precision diagnostic output.</p>
                                </div>
                            </div>

                            <form onSubmit={handlePredict} className="space-y-10">
                                <div className="p-5 bg-blue-50 border border-blue-100 rounded-2xl flex gap-4 text-blue-800 text-sm">
                                    <AlertCircle className="shrink-0" size={20} />
                                    <p className="font-semibold">Ensure clinical accuracy. Predicted results are for professional guidance and should be verified by a licensed specialist.</p>
                                </div>

                                <div className="space-y-12">
                                    {/* Metabolic Data (Diabetes) */}
                                    {selectedModule === 'diabetes' && (
                                        <div className="space-y-8">
                                            <h3 className="text-xl font-bold border-b border-slate-100 pb-3 text-black">Metabolic Data (Diabetes)</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                {Object.keys(diabetesForm).map((key) => {
                                                    if (key === 'Pregnancies' && diabetesForm.Gender === 'Male') return null;

                                                    if (key === 'Gender') {
                                                        return (
                                                            <div key={key} className="space-y-2">
                                                                <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">Gender</Label>
                                                                <select
                                                                    className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                    value={diabetesForm.Gender}
                                                                    onChange={(e) => setDiabetesForm({ ...diabetesForm, Gender: e.target.value })}
                                                                >
                                                                    <option value="Female">Female</option>
                                                                    <option value="Male">Male</option>
                                                                </select>
                                                            </div>
                                                        );
                                                    }

                                                    let min = 0;
                                                    let max = 1000;
                                                    if (key === 'Age') { min = 0; max = 120; }
                                                    else if (key === 'Height') { min = 50; max = 300; }
                                                    else if (key === 'Weight') { min = 10; max = 500; }
                                                    else if (key === 'Pregnancies') { min = 0; max = 20; }
                                                    else if (key === 'Glucose' || key === 'FBS') { min = 0; max = 500; }
                                                    else if (key === 'BloodPressure') { min = 0; max = 300; }
                                                    else if (key === 'SkinThickness') { min = 0; max = 100; }
                                                    else if (key === 'Insulin') { min = 0; max = 1000; }
                                                    else if (key === 'DiabetesPedigreeFunction') { min = 0; max = 5; }
                                                    else if (key === 'HbA1c') { min = 3; max = 20; }
                                                    else if (key === 'Cholesterol' || key === 'LDL' || key === 'Triglycerides') { min = 0; max = 600; }
                                                    else if (key === 'HDL') { min = 0; max = 150; }
                                                    else if (key === 'Creatinine') { min = 0; max = 15; }
                                                    else if (key === 'BUN') { min = 0; max = 100; }
                                                    else if (key === 'UricAcid') { min = 0; max = 20; }
                                                    else if (key === 'UrineMicroalbumin') { min = 0; max = 500; }

                                                    let labelText = key === 'Height' ? 'Height (cm)' : key === 'Weight' ? 'Weight (kg)' : key.replace(/([A-Z])/g, ' $1');
                                                    if (key === 'Cholesterol') labelText = 'Total Cholesterol (mg/dL)';
                                                    if (key === 'HDL') labelText = 'HDL (mg/dL)';
                                                    if (key === 'LDL') labelText = 'LDL (mg/dL)';
                                                    if (key === 'Triglycerides') labelText = 'Triglycerides (mg/dL)';
                                                    if (key === 'BUN') labelText = 'BUN (mg/dL)';
                                                    if (key === 'Creatinine' || key === 'UricAcid') labelText += ' (mg/dL)';
                                                    if (key === 'UrineMicroalbumin') labelText += ' (mg/L)';

                                                    return (
                                                        <div key={key} className="space-y-2">
                                                            <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">
                                                                {labelText}
                                                            </Label>
                                                            <Input
                                                                type="number"
                                                                step="any"
                                                                min={min}
                                                                max={max}
                                                                required
                                                                value={(diabetesForm as any)[key]}
                                                                onChange={(e) => setDiabetesForm({ ...diabetesForm, [key]: e.target.value === '' ? '' : parseFloat(e.target.value) })}
                                                                className="bg-slate-50 border-slate-200 h-11"
                                                            />
                                                            <p className="text-[10px] text-slate-400 font-medium pl-1">Range: {min} – {max}</p>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Cardiovascular Metrics (Heart) */}
                                    {selectedModule === 'heart' && (
                                        <div className="space-y-8 pt-10">
                                            <h3 className="text-xl font-bold border-b border-slate-100 pb-3 text-black">Cardiovascular Metrics (Heart)</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                {Object.keys(heartForm).map((key) => {
                                                    const isDropdown = ['Gender', 'ChestPainType', 'FastingBloodSugar', 'RestingECG', 'ExerciseInducedAngina', 'STSlope', 'MajorVessels', 'Thalassemia'].includes(key);

                                                    let labelText = key.replace(/([A-Z])/g, ' $1').trim();
                                                    if (key === 'RestingBloodPressure') labelText = 'Resting Blood Pressure (mm Hg)';
                                                    if (key === 'Cholesterol') labelText = 'Serum Cholesterol (mg/dl)';
                                                    if (key === 'MaxHeartRate') labelText = 'Max Heart Rate Achieved';
                                                    if (key === 'STDepression') labelText = 'ST Depression (Oldpeak)';
                                                    if (key === 'SystolicBP') labelText = 'Systolic BP (mm Hg)';
                                                    if (key === 'DiastolicBP') labelText = 'Diastolic BP (mm Hg)';
                                                    if (key === 'LDL') labelText = 'LDL Cholesterol (mg/dl)';

                                                    if (isDropdown) {
                                                        let options: { v: number | string, l: string }[] = [];
                                                        if (key === 'Gender') options = [{ v: 'Male', l: 'Male' }, { v: 'Female', l: 'Female' }];
                                                        else if (key === 'ChestPainType') options = [{ v: 0, l: 'Typical Angina' }, { v: 1, l: 'Atypical Angina' }, { v: 2, l: 'Non-anginal Pain' }, { v: 3, l: 'Asymptomatic' }];
                                                        else if (key === 'FastingBloodSugar') options = [{ v: 0, l: '< 120 mg/dl' }, { v: 1, l: '> 120 mg/dl' }];
                                                        else if (key === 'RestingECG') options = [{ v: 0, l: 'Normal' }, { v: 1, l: 'ST-T wave abnormality' }, { v: 2, l: 'Left ventricular hypertrophy' }];
                                                        else if (key === 'ExerciseInducedAngina') options = [{ v: 0, l: 'No' }, { v: 1, l: 'Yes' }];
                                                        else if (key === 'STSlope') options = [{ v: 0, l: 'Upsloping' }, { v: 1, l: 'Flat' }, { v: 2, l: 'Downsloping' }];
                                                        else if (key === 'MajorVessels') options = [{ v: 0, l: '0 vessels' }, { v: 1, l: '1 vessel' }, { v: 2, l: '2 vessels' }, { v: 3, l: '3 vessels' }, { v: 4, l: '4 vessels' }];
                                                        else if (key === 'Thalassemia') options = [{ v: 0, l: 'Normal' }, { v: 1, l: 'Fixed Defect' }, { v: 2, l: 'Reversable Defect' }, { v: 3, l: 'Unknown' }];

                                                        return (
                                                            <div key={key} className="space-y-2">
                                                                <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">{labelText}</Label>
                                                                <select
                                                                    className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                    value={(heartForm as any)[key]}
                                                                    onChange={(e) => setHeartForm({ ...heartForm, [key]: e.target.value })}
                                                                >
                                                                    {options.map(opt => <option key={opt.v} value={opt.v}>{opt.l}</option>)}
                                                                </select>
                                                            </div>
                                                        );
                                                    }

                                                    let min = 0;
                                                    let max = 1000;
                                                    if (key === 'Age') { min = 0; max = 120; }
                                                    else if (key === 'RestingBloodPressure' || key === 'SystolicBP' || key === 'DiastolicBP') { min = 0; max = 300; }
                                                    else if (key === 'Cholesterol' || key === 'LDL') { min = 0; max = 600; }
                                                    else if (key === 'MaxHeartRate') { min = 0; max = 300; }
                                                    else if (key === 'STDepression') { min = 0; max = 10; }

                                                    return (
                                                        <div key={key} className="space-y-2">
                                                            <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">{labelText}</Label>
                                                            <Input
                                                                type="number"
                                                                step="any"
                                                                min={min}
                                                                max={max}
                                                                required
                                                                value={(heartForm as any)[key]}
                                                                onChange={(e) => setHeartForm({ ...heartForm, [key]: e.target.value === '' ? '' : parseFloat(e.target.value) })}
                                                                className="bg-slate-50 border-slate-200 h-11"
                                                            />
                                                            <p className="text-[10px] text-slate-400 font-medium pl-1">Range: {min} – {max}</p>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Neurological Assessment (Parkinson) */}
                                    {(selectedModule === 'parkinson') && (
                                        <div className="space-y-8 pt-10">
                                            <h3 className="text-xl font-bold border-b border-slate-100 pb-3 text-black">Neurological Assessment (Parkinson)</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                                {Object.keys(parkinsonForm).map((key) => {
                                                    const parkinsonLabels: Record<string, string> = {
                                                        'MDVP_FoHz': 'Fundamental Frequency',
                                                        'MDVP_FhiHz': 'Max Pitch Frequency',
                                                        'MDVP_FloHz': 'Min Pitch Frequency',
                                                        'MDVP_Jitterpct': 'Jitter (%)',
                                                        'MDVP_JitterAbs': 'Jitter (Abs)',
                                                        'MDVP_RAP': 'Jitter RAP',
                                                        'MDVP_PPQ': 'Jitter PPQ',
                                                        'Jitter_DDP': 'Jitter DDP',
                                                        'MDVP_Shimmer': 'Shimmer Amplitude',
                                                        'MDVP_ShimmerdB': 'Shimmer (dB)',
                                                        'Shimmer_APQ3': 'Shimmer APQ3',
                                                        'Shimmer_APQ5': 'Shimmer APQ5',
                                                        'MDVP_APQ': 'Shimmer APQ',
                                                        'Shimmer_DDA': 'Shimmer DDA',
                                                        'NHR': 'Noise-to-Harmonics',
                                                        'HNR': 'Harmonics-to-Noise',
                                                        'RPDE': 'Nonlinear Complexity',
                                                        'DFA': 'Signal Fractal Scaling',
                                                        'spread1': 'Nonlinear Frequency 1',
                                                        'spread2': 'Nonlinear Frequency 2',
                                                        'D2': 'Correlation Dimension',
                                                        'PPE': 'Pitch Period Entropy',
                                                        'mmse': 'Cognitive Impairment Score'
                                                    };

                                                    if (key === 'Gender') {
                                                        return (
                                                            <div key={key} className="space-y-2">
                                                                <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">Gender</Label>
                                                                <select className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={parkinsonForm.Gender} onChange={(e) => setParkinsonForm({ ...parkinsonForm, Gender: e.target.value })}>
                                                                    <option value="Male">Male</option>
                                                                    <option value="Female">Female</option>
                                                                </select>
                                                            </div>
                                                        );
                                                    } else if (key === 'Age') {
                                                        return (
                                                            <div key={key} className="space-y-2">
                                                                <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">Age</Label>
                                                                <Input type="number" min={0} max={120} required value={parkinsonForm.Age} onChange={(e) => setParkinsonForm({ ...parkinsonForm, Age: e.target.value === '' ? ('' as any) : parseInt(e.target.value) })} className="bg-slate-50 border-slate-200 h-11" />
                                                            </div>
                                                        );
                                                    } else if (key !== 'motor_score') {
                                                        let min = 0;
                                                        let max = 100;
                                                        if (key.includes('Hz')) { min = 0; max = 500; }
                                                        else if (key.includes('Jitter') || key.includes('Shimmer') && !key.includes('dB') || key === 'MDVP_APQ') { min = 0; max = 1; }
                                                        else if (key === 'MDVP_ShimmerdB') { min = 0; max = 5; }
                                                        else if (key === 'NHR' || key === 'PPE' || key === 'spread2') { min = 0; max = 1; }
                                                        else if (key === 'HNR') { min = 0; max = 50; }
                                                        else if (key === 'RPDE' || key === 'DFA') { min = 0; max = 2; }
                                                        else if (key === 'spread1') { min = -15; max = 5; }
                                                        else if (key === 'D2') { min = 0; max = 10; }
                                                        else if (key === 'mmse') { min = 0; max = 30; }

                                                        return (
                                                            <div key={key} className="space-y-2">
                                                                <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">{parkinsonLabels[key] || key}</Label>
                                                                <Input type="number" step="any" min={min} max={max} required value={(parkinsonForm as any)[key]} onChange={(e) => setParkinsonForm({ ...parkinsonForm, [key]: e.target.value === '' ? '' : parseFloat(e.target.value) })} className="bg-slate-50 border-slate-200 h-11" />
                                                                <p className="text-[10px] text-slate-400 font-medium pl-1">Range: {min} – {max}</p>
                                                            </div>
                                                        );
                                                    } else {
                                                        return (
                                                            <div key={key} className="space-y-2">
                                                                <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">Motor Score (UPDRS Part III)</Label>
                                                                <Input type="number" step="any" min={0} max={108} required value={(parkinsonForm as any)[key]} onChange={(e) => setParkinsonForm({ ...parkinsonForm, [key]: e.target.value === '' ? '' : parseFloat(e.target.value) })} className="bg-slate-50 border-slate-200 h-11" />
                                                                <p className="text-[10px] text-slate-400 font-medium pl-1">Range: 0 – 108</p>
                                                            </div>
                                                        );
                                                    }
                                                })}
                                            </div>
                                        </div>
                                    )}

                                </div>

                                <div className="pt-10 border-t border-slate-100 flex justify-end">
                                    <Button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 py-6 px-16 text-xl font-bold gap-3 group">
                                        {loading ? <Loader className="animate-spin" size={28} /> : <>GENERATE ANALYSIS <ChevronRight size={24} className="group-hover:translate-x-1 transition-transform" /></>}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </motion.div>
            )}
        </div>
    );
};

export default PredictionPage;
