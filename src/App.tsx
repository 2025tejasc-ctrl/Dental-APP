/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Camera, RefreshCw, ShieldAlert, Activity, Heart, User, ClipboardList, AlertCircle, CheckCircle2, Loader2, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeDentalImage } from './services/geminiService';

interface AnalysisResult {
  facialAffectAnalysis: {
    stressMarkers: string[];
    jawTension: string;
    eyeWidening: boolean;
    posture: string;
    emotionalBaseline: 'Calm' | 'Anxious' | 'Fearful';
  };
  dentalVisualExamination: {
    plaqueAccumulation: string;
    gumHealth: string;
    discoloration: string;
    caries: string;
    alignment: string;
    enamelWear: string;
    tartar: string;
    bleeding: string;
    hygieneLevel: 'Good' | 'Fair' | 'Poor';
  };
  riskPrediction: {
    cariesRisk: 'Low' | 'Moderate' | 'High';
    periodontalRisk: 'Low' | 'Moderate' | 'High';
    anxietyLevel: 'Low' | 'Moderate' | 'High';
  };
  summary: {
    clinicalImpression: string;
    behavioralImpression: string;
    recommendedAction: string;
  };
}

interface PatientDetails {
  name: string;
  age: string;
  gender: string;
  reasonForVisit: string;
  dentalHistory: string;
  das: number;
  pcs: number;
  hygiene: number;
  compliance: number;
}

export default function App() {
  const [step, setStep] = useState<'details' | 'metrics' | 'capture' | 'results'>('details');
  const [patient, setPatient] = useState<PatientDetails>({ 
    name: '', 
    age: '', 
    gender: '', 
    reasonForVisit: '', 
    dentalHistory: '',
    das: 10,
    pcs: 20,
    hygiene: 75,
    compliance: 85
  });
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setError(null);
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Camera access denied. Please enable camera permissions.");
    }
  }, []);

  useEffect(() => {
    if (step === 'capture') {
      startCamera();
    }
    return () => {
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [step]);

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const base64Image = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
        const analysis = await analyzeDentalImage(base64Image, patient);
        setResult(analysis);
        setStep('results');
      }
    } catch (err) {
      console.error("Analysis failed:", err);
      setError("Failed to analyze image. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
    setStep('details');
    setPatient({ 
      name: '', 
      age: '', 
      gender: '', 
      reasonForVisit: '', 
      dentalHistory: '',
      das: 10,
      pcs: 20,
      hygiene: 75,
      compliance: 85
    });
  };

  const RiskBadge = ({ level }: { level: 'Low' | 'Moderate' | 'High' }) => {
    const colors = {
      Low: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      Moderate: 'bg-amber-100 text-amber-700 border-amber-200',
      High: 'bg-rose-100 text-rose-700 border-rose-200',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${colors[level]}`}>
        {level}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans selection:bg-indigo-100">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
            <Activity className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Dentivision AI</h1>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Clinical & Behavioral Vision System</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-bold text-slate-900">Dr. Maithilee Gawali</span>
            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Founder & AI Developer - Dentivision AI</span>
          </div>
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg border border-slate-200">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-xs font-semibold text-slate-600">SYSTEM LIVE</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {step === 'details' && (
            <motion.div
              key="details"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto bg-white rounded-[2.5rem] shadow-xl border border-slate-200 overflow-hidden"
            >
              <div className="bg-indigo-600 p-8 text-white">
                <h2 className="text-3xl font-bold mb-2">Patient Intake</h2>
                <p className="text-indigo-100">Please provide patient details to begin clinical assessment.</p>
              </div>
              <form 
                className="p-8 space-y-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  setStep('metrics');
                }}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Full Name</label>
                    <input 
                      required
                      type="text"
                      value={patient.name}
                      onChange={(e) => setPatient({ ...patient, name: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      placeholder="Tejas chavan"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Age</label>
                    <input 
                      required
                      type="number"
                      value={patient.age}
                      onChange={(e) => setPatient({ ...patient, age: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      placeholder="25"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Gender</label>
                    <select 
                      required
                      value={patient.gender}
                      onChange={(e) => setPatient({ ...patient, gender: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Reason for Visit</label>
                    <input 
                      required
                      type="text"
                      value={patient.reasonForVisit}
                      onChange={(e) => setPatient({ ...patient, reasonForVisit: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      placeholder="Routine Checkup"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Dental History</label>
                    <textarea 
                      value={patient.dentalHistory}
                      onChange={(e) => setPatient({ ...patient, dentalHistory: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all min-h-[100px]"
                      placeholder="Previous treatments, allergies, or conditions (e.g., Fillings in 2022, Penicillin allergy)"
                    />
                  </div>
                </div>
                <button 
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2 active:scale-95"
                >
                  Proceed to Capture
                  <ChevronRight className="w-5 h-5" />
                </button>
              </form>
            </motion.div>
          )}

          {step === 'metrics' && (
            <motion.div
              key="metrics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto bg-white rounded-[2.5rem] shadow-xl border border-slate-200 overflow-hidden"
            >
              <div className="p-10 space-y-10">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center">
                    <Activity className="w-8 h-8 text-indigo-600" />
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold text-slate-900">Metric Quantization</h2>
                    <p className="text-slate-500 text-lg">Translating subjective behavior into data</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-12">
                  {/* DAS */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <h3 className="text-xl font-bold text-indigo-600">Dental Anxiety Scale (DAS)</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">LEVEL OF DISTRESS ASSOCIATED WITH DENTAL VISITS</p>
                      </div>
                      <div className="bg-indigo-50 px-3 py-1 rounded-full">
                        <span className="text-indigo-600 font-bold">{patient.das}</span>
                        <span className="text-slate-400 font-bold ml-1">/ 20</span>
                      </div>
                    </div>
                    <input 
                      type="range" min="0" max="20" 
                      value={patient.das}
                      onChange={(e) => setPatient({...patient, das: parseInt(e.target.value)})}
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                  </div>

                  {/* PCS */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <h3 className="text-xl font-bold text-slate-800">Pain Catastrophizing (PCS)</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">EXAGGERATED NEGATIVE ORIENTATION TOWARD PAIN</p>
                      </div>
                      <div className="bg-indigo-50 px-3 py-1 rounded-full">
                        <span className="text-indigo-600 font-bold">{patient.pcs}</span>
                        <span className="text-slate-400 font-bold ml-1">/ 52</span>
                      </div>
                    </div>
                    <input 
                      type="range" min="0" max="52" 
                      value={patient.pcs}
                      onChange={(e) => setPatient({...patient, pcs: parseInt(e.target.value)})}
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                  </div>

                  {/* Hygiene */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <h3 className="text-xl font-bold text-slate-800">Oral Hygiene Efficacy</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">OBSERVED QUALITY OF HOME-CARE MAINTENANCE</p>
                      </div>
                      <div className="bg-indigo-50 px-3 py-1 rounded-full">
                        <span className="text-indigo-600 font-bold">{patient.hygiene}</span>
                        <span className="text-slate-400 font-bold ml-1">/ 100</span>
                      </div>
                    </div>
                    <input 
                      type="range" min="0" max="100" 
                      value={patient.hygiene}
                      onChange={(e) => setPatient({...patient, hygiene: parseInt(e.target.value)})}
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                  </div>

                  {/* Compliance */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <h3 className="text-xl font-bold text-slate-800">Clinical Compliance Rate</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">HISTORICAL ADHERENCE TO APPOINTMENT SCHEDULES</p>
                      </div>
                      <div className="bg-indigo-50 px-3 py-1 rounded-full">
                        <span className="text-indigo-600 font-bold">{patient.compliance}</span>
                        <span className="text-slate-400 font-bold ml-1">/ 100</span>
                      </div>
                    </div>
                    <input 
                      type="range" min="0" max="100" 
                      value={patient.compliance}
                      onChange={(e) => setPatient({...patient, compliance: parseInt(e.target.value)})}
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    onClick={() => setStep('details')}
                    className="flex-1 px-8 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold transition-all active:scale-95"
                  >
                    Back to Intake
                  </button>
                  <button 
                    onClick={() => setStep('capture')}
                    className="flex-[2] bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2 active:scale-95"
                  >
                    Proceed to Camera Capture
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 'capture' && (
            <motion.div
              key="capture"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{patient.name}</h3>
                    <p className="text-xs text-slate-500">{patient.age}y • {patient.gender} • {patient.reasonForVisit}</p>
                  </div>
                  <button onClick={() => setStep('details')} className="text-xs font-bold text-indigo-600 hover:underline">Edit Details</button>
                </div>

                <div className="relative aspect-[4/3] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border-4 border-white group">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted 
                    className={`w-full h-full object-cover transition-opacity duration-500 ${isAnalyzing ? 'opacity-50' : 'opacity-100'}`}
                  />
                  <AnimatePresence>
                    {isAnalyzing && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 flex flex-col items-center justify-center bg-indigo-900/40 backdrop-blur-sm"
                      >
                        <Loader2 className="w-12 h-12 text-white animate-spin mb-4" />
                        <p className="text-white font-bold text-lg tracking-widest uppercase">Analyzing Patient...</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {error && (
                    <div className="absolute inset-0 flex items-center justify-center bg-rose-50/90 p-8 text-center">
                      <div className="space-y-4">
                        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
                        <p className="text-rose-900 font-medium">{error}</p>
                        <button onClick={startCamera} className="px-6 py-2 bg-rose-600 text-white rounded-xl font-bold">Retry</button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={captureAndAnalyze}
                  disabled={isAnalyzing || !!error}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white py-4 rounded-2xl font-bold shadow-xl transition-all flex items-center justify-center gap-3 active:scale-95"
                >
                  <Camera className="w-6 h-6" />
                  {isAnalyzing ? 'PROCESSING...' : 'CAPTURE & ANALYZE'}
                </button>
              </div>

              <div className="lg:col-span-7 flex flex-col items-center justify-center text-center p-12 bg-white rounded-[2rem] border-2 border-dashed border-slate-200">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                  <Camera className="w-10 h-10 text-slate-300" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Ready for Capture</h2>
                <p className="text-slate-500 max-w-sm">Position the patient within the frame and ensure clear visibility of the oral cavity.</p>
              </div>
            </motion.div>
          )}

          {step === 'results' && result && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Patient Info Header */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-slate-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{patient.name}</h3>
                    <p className="text-sm text-slate-500">{patient.age} years • {patient.gender} • {patient.reasonForVisit}</p>
                  </div>
                </div>
                <button onClick={reset} className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold transition-colors">New Patient</button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-4 space-y-6">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Risk Assessment</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Caries Risk</span>
                        <RiskBadge level={result.riskPrediction.cariesRisk} />
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Periodontal Risk</span>
                        <RiskBadge level={result.riskPrediction.periodontalRisk} />
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Anxiety Level</span>
                        <RiskBadge level={result.riskPrediction.anxietyLevel} />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="bg-indigo-50/50 px-6 py-4 border-b border-slate-100">
                      <h3 className="font-bold text-slate-800">Behavioral Insights</h3>
                    </div>
                    <div className="p-6 space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-500">Baseline</span>
                        <span className="text-sm font-bold text-indigo-600">{result.facialAffectAnalysis.emotionalBaseline}</span>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Markers</p>
                        <div className="flex flex-wrap gap-2">
                          {result.facialAffectAnalysis.stressMarkers.map((m, i) => (
                            <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold">{m}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-8 space-y-6">
                  <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                    <div className="bg-emerald-50/50 px-8 py-6 border-b border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Activity className="w-5 h-5 text-emerald-600" />
                        <h3 className="font-bold text-slate-800">Clinical Findings</h3>
                      </div>
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold">Hygiene: {result.dentalVisualExamination.hygieneLevel}</span>
                    </div>
                    <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                      {[
                        { label: 'Gum Health', value: result.dentalVisualExamination.gumHealth },
                        { label: 'Plaque', value: result.dentalVisualExamination.plaqueAccumulation },
                        { label: 'Caries', value: result.dentalVisualExamination.caries },
                        { label: 'Alignment', value: result.dentalVisualExamination.alignment },
                        { label: 'Enamel', value: result.dentalVisualExamination.enamelWear },
                        { label: 'Tartar', value: result.dentalVisualExamination.tartar },
                      ].map((item, i) => (
                        <div key={i} className="flex justify-between items-center border-b border-slate-50 pb-2">
                          <span className="text-sm text-slate-500">{item.label}</span>
                          <span className="text-sm font-medium text-slate-800">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-900 rounded-[2rem] p-8 text-white shadow-2xl">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Clinical Impression</p>
                          <p className="text-slate-200 text-sm leading-relaxed">{result.summary.clinicalImpression}</p>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Behavioral Impression</p>
                          <p className="text-slate-200 text-sm leading-relaxed">{result.summary.behavioralImpression}</p>
                        </div>
                      </div>
                      <div className="bg-white/10 rounded-2xl p-6 border border-white/10 flex flex-col justify-center">
                        <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3">Recommended Clinical Action</p>
                        <p className="text-lg font-bold text-white leading-tight">{result.summary.recommendedAction}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
