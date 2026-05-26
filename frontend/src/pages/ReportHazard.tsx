import React, { useState, useRef } from 'react';
import {
    Upload,
    Shield,
    MapPin,
    Video,
    AlertCircle,
    CheckCircle2,
    Loader2,
    X,
    FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';

const ReportHazard: React.FC = () => {
    const [step, setStep] = useState(1);
    const [isUploading, setIsUploading] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    type ReportType = 'hazard' | 'violation' | 'accident' | 'theft' | 'harassment';
    const [reportType, setReportType] = useState<ReportType>('hazard');
    const [description, setDescription] = useState('');
    const [subtype, setSubtype] = useState('');
    const [violatorVehicleNumber, setViolatorVehicleNumber] = useState('');
    const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const typeIcons: Record<ReportType, any> = {
        hazard: { icon: AlertCircle, label: 'Road Hazard', color: 'bg-orange-500', points: '+50 pts' },
        violation: { icon: Video, label: 'Traffic Violation', color: 'bg-red-500', points: 'Cash Bounty' },
        accident: { icon: Shield, label: 'Accident (SOS)', color: 'bg-slate-900', points: 'Emergency' },
        theft: { icon: FileText, label: 'Theft/Harass', color: 'bg-purple-600', points: 'Cash Bounty' },
        harassment: { icon: Video, label: 'Harassment', color: 'bg-pink-600', points: 'Cash Bounty' }
    };

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
            proceedToNext();
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            proceedToNext();
        }
    };

    const detectLocation = () => {
        setIsUploading(true);
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setLocation({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    });
                    setIsUploading(false);
                },
                (error) => {
                    console.error("Geolocation error:", error);
                    // Fallback to Delhi
                    setLocation({ lat: 9.9312, lng: 76.2673 });
                    setIsUploading(false);
                }
            );
        } else {
            setLocation({ lat: 9.9312, lng: 76.2673 });
            setIsUploading(false);
        }
    };

    const proceedToNext = () => setStep(step + 1);

    const submitReport = async () => {
        if (!file || !location) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append('type', reportType);
        formData.append('subtype', subtype || 'Unspecified');
        formData.append('description', description);
        formData.append('latitude', location.lat.toString());
        formData.append('longitude', location.lng.toString());
        if (violatorVehicleNumber) formData.append('violator_vehicle_number', violatorVehicleNumber);
        formData.append('file', file);

        try {
            await api.post('/reports/upload', formData);
            setIsUploading(false);
            setStep(4); // Success step
        } catch (error) {
            console.error("Upload error:", error);
            setIsUploading(false);
            alert("Failed to submit report. Please check your connection.");
        }
    };

    return (
        <div className="max-w-2xl mx-auto py-4 md:py-8">
            <div className="mb-8 text-center md:text-left">
                <h2 className="text-3xl font-black text-slate-800 tracking-tight">Report Incident</h2>
                <p className="text-slate-500">Real-time alerts save lives and earn rewards.</p>

                {/* Progress Bar */}
                <div className="flex gap-2 mt-6">
                    {[1, 2, 3].map((s) => (
                        <div
                            key={s}
                            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= s ? 'bg-bharat-green' : 'bg-slate-200'}`}
                        />
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                {step === 1 && (
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                    >
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {(Object.keys(typeIcons) as ReportType[]).map((type) => {
                                const info = typeIcons[type];
                                const isActive = reportType === type;
                                const Icon = info.icon;
                                return (
                                    <button
                                        key={type}
                                        onClick={() => setReportType(type)}
                                        className={`p-4 rounded-3xl border-2 transition-all flex flex-col items-center gap-2 group ${isActive ? 'border-bharat-green bg-green-50' : 'border-slate-100 hover:border-slate-200 bg-white'}`}
                                    >
                                        <div className={`p-3 rounded-xl transition-transform group-hover:scale-110 ${isActive ? 'bg-bharat-green text-white' : 'bg-slate-50 text-slate-400'}`}>
                                            <Icon size={24} />
                                        </div>
                                        <div className="text-center">
                                            <p className={`text-xs font-black ${isActive ? 'text-bharat-green' : 'text-slate-600'}`}>{info.label}</p>
                                            <p className="text-[10px] text-slate-400 font-bold">{info.points}</p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        <div
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-3 border-dashed rounded-[2.5rem] p-12 flex flex-col items-center justify-center gap-4 transition-all cursor-pointer ${dragActive ? 'border-bharat-green bg-green-50 ring-4 ring-green-100' : 'border-slate-200 hover:border-slate-300 bg-white shadow-sm'}`}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                className="hidden"
                                accept={reportType === 'violation' ? "video/*" : "video/*,image/*"}
                                onChange={handleFileChange}
                            />
                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 group-hover:scale-110 transition-transform">
                                {file ? <CheckCircle2 className="text-bharat-green" size={32} /> : <Upload size={32} />}
                            </div>
                            <div className="text-center">
                                <p className="text-sm font-bold text-slate-800">{file ? file.name : 'Upload Evidence'}</p>
                                <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">
                                    {reportType === 'violation' ? 'Video Only (Required)' : 'Video or Photo'}
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                    >
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Category / Title</label>
                                <input
                                    type="text"
                                    value={subtype}
                                    onChange={(e) => setSubtype(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 focus:ring-2 focus:ring-bharat-green focus:border-transparent transition-all outline-none"
                                    placeholder="e.g., Deep Pothole, Incorrect Signal"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Detailed Description</label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 focus:ring-2 focus:ring-bharat-green focus:border-transparent transition-all outline-none"
                                    placeholder="Describe the issue (e.g., Deep pothole after the bridge...)"
                                    rows={4}
                                />
                            </div>

                            {reportType === 'violation' && (
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Violator Vehicle Number</label>
                                    <input
                                        type="text"
                                        value={violatorVehicleNumber}
                                        onChange={(e) => setViolatorVehicleNumber(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 focus:ring-2 focus:ring-bharat-green focus:border-transparent transition-all outline-none"
                                        placeholder="e.g., KL-01-AB-1234"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Location Identity</label>
                                {!location ? (
                                    <button
                                        onClick={detectLocation}
                                        disabled={isUploading}
                                        className="w-full py-4 bg-slate-100 hover:bg-slate-200 rounded-2xl border-2 border-dashed border-slate-300 text-slate-500 font-semibold flex items-center justify-center gap-2 transition-all"
                                    >
                                        {isUploading ? <Loader2 className="animate-spin" /> : <MapPin size={20} />}
                                        {isUploading ? 'Detecting...' : 'Fetch Current GPS Location'}
                                    </button>
                                ) : (
                                    <div className="flex items-center justify-between p-4 bg-green-50 border border-bharat-green/20 rounded-2xl">
                                        <div className="flex items-center gap-3">
                                            <MapPin className="text-bharat-green" />
                                            <span className="font-bold text-bharat-green text-sm">Location Captured: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>
                                        </div>
                                        <button onClick={() => setLocation(null)} className="text-slate-400 hover:text-red-500"><X size={18} /></button>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <button onClick={() => setStep(1)} className="flex-1 py-4 text-slate-500 font-bold">Back</button>
                            <button
                                onClick={proceedToNext}
                                disabled={!description || !location}
                                className="flex-[2] py-4 bg-bharat-green text-white rounded-2xl font-bold shadow-lg shadow-green-900/10 disabled:opacity-50"
                            >
                                Continue
                            </button>
                        </div>
                    </motion.div>
                )}

                {step === 3 && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl text-center space-y-6"
                    >
                        <div className="w-24 h-24 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                            <AlertCircle size={48} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-slate-800">Final Verification</h3>
                            <p className="text-slate-500 mt-2">AI will analyze your {reportType} for authenticity. False reports may lead to point deduction.</p>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl text-left">
                            <div className="flex justify-between py-2 border-b border-slate-200">
                                <span className="text-slate-500">Type</span>
                                <span className="font-bold capitalize">{reportType}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-slate-200">
                                <span className="text-slate-500">File</span>
                                <span className="font-bold truncate max-w-[150px]">{file?.name}</span>
                            </div>
                            <div className="flex justify-between py-2">
                                <span className="text-slate-500">Points Expected</span>
                                <span className="font-bold text-bharat-green text-lg">+50</span>
                            </div>
                        </div>

                        <button
                            onClick={submitReport}
                            disabled={isUploading}
                            className="w-full py-4 bg-bharat-green text-white rounded-2xl font-bold shadow-xl shadow-green-900/10 flex items-center justify-center gap-2"
                        >
                            {isUploading ? <Loader2 className="animate-spin" /> : null}
                            {isUploading ? 'Uploading & Analyzing...' : 'Submit Report'}
                        </button>
                    </motion.div>
                )}

                {step === 4 && (
                    <motion.div
                        initial={{ opacity: 0, y: 100 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center py-12"
                    >
                        <div className="w-32 h-32 bg-green-100 text-bharat-green rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                            <CheckCircle2 size={64} className="drop-shadow-sm" />
                        </div>
                        <h3 className="text-4xl font-bold text-slate-900 mb-2">Subhashitham!</h3>
                        <p className="text-xl text-slate-500 max-w-sm mx-auto">Your report has been submitted for AI verification. Points will be added soon.</p>

                        <button
                            onClick={() => {
                                setStep(1);
                                setFile(null);
                                setDescription('');
                                setSubtype('');
                                setViolatorVehicleNumber('');
                                setLocation(null);
                            }}
                            className="mt-12 px-12 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
                        >
                            Create New Report
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ReportHazard;
