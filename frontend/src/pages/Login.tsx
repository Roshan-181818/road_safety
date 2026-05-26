import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Mail, Lock, Loader2, ArrowRight, UserPlus } from 'lucide-react';
import api from '../services/api';

const Login: React.FC = () => {
    const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [village, setVillage] = useState('Bharat');
    const [vehicleNumber, setVehicleNumber] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        try {
            if (mode === 'login') {
                const response = await api.post('/auth/login', { email, password });
                sessionStorage.setItem('token', response.data.access_token);
                // Dispatch event so App.tsx knows to refetch user instantly
                window.dispatchEvent(new Event('refresh-user'));
                window.location.href = '/';
            } else if (mode === 'register') {
                const response = await api.post('/auth/register', {
                    full_name: fullName,
                    email,
                    password,
                    village,
                    vehicle_number: vehicleNumber
                });
                sessionStorage.setItem('token', response.data.access_token);
                window.dispatchEvent(new Event('refresh-user'));
                window.location.href = '/';
            } else if (mode === 'forgot') {
                await api.post('/auth/forgot-password', { email });
                setSuccess('Check your inbox (mock). We sent a reset link.');
            }
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Authentication failed');
        } finally {
            setLoading(false);
        }
    };

    const getTitle = () => {
        if (mode === 'login') return 'Welcome Back!';
        if (mode === 'register') return 'Join the Force';
        return 'Reset Password';
    };

    const getSubtitle = () => {
        if (mode === 'login') return 'Protecting Bharat roads with you.';
        if (mode === 'register') return 'Start reporting road hazards today.';
        return 'Enter your email to get a reset link.';
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-md w-full bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl p-8 md:p-12 relative overflow-hidden"
            >
                <div className="relative z-10">
                    <div className="flex flex-col items-center mb-10">
                        <div className="bg-bharat-green p-4 rounded-3xl shadow-lg shadow-green-900/20 mb-4">
                            <Shield className="text-white w-10 h-10" />
                        </div>
                        <h2 className="text-3xl font-black text-slate-800 tracking-tight text-center">
                            {getTitle()}
                        </h2>
                        <p className="text-slate-500 mt-2 text-center text-sm">
                            {getSubtitle()}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === 'register' && (
                            <div className="space-y-4">
                                <div className="relative">
                                    <UserPlus className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        placeholder="Full Name"
                                        required
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-bharat-green focus:border-transparent transition-all outline-none"
                                    />
                                </div>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        placeholder="Village / Location (e.g., Kochi)"
                                        required
                                        value={village}
                                        onChange={(e) => setVillage(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-bharat-green focus:border-transparent transition-all outline-none"
                                    />
                                </div>
                                <div className="relative">
                                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        placeholder="Vehicle Number (e.g., KL-01-AB-1234)"
                                        required
                                        value={vehicleNumber}
                                        onChange={(e) => setVehicleNumber(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-bharat-green focus:border-transparent transition-all outline-none"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input
                                type="email"
                                placeholder="Email Address"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-bharat-green focus:border-transparent transition-all outline-none"
                            />
                        </div>

                        {mode !== 'forgot' && (
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                                <input
                                    type="password"
                                    placeholder="Secret Password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-bharat-green focus:border-transparent transition-all outline-none"
                                />
                            </div>
                        )}

                        {mode === 'login' && (
                            <div className="text-right">
                                <button
                                    type="button"
                                    onClick={() => setMode('forgot')}
                                    className="text-xs font-bold text-slate-400 hover:text-bharat-green transition-colors"
                                >
                                    Forgot Password?
                                </button>
                            </div>
                        )}

                        {error && (
                            <p className="text-red-500 text-sm font-bold bg-red-50 p-3 rounded-xl border border-red-100 flex items-center gap-2">
                                <AlertCircle size={16} />
                                {error}
                            </p>
                        )}

                        {success && (
                            <p className="text-bharat-green text-sm font-bold bg-green-50 p-3 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle size={16} />
                                {success}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-bharat-green text-white rounded-2xl py-4 font-black shadow-xl shadow-green-900/10 hover:bg-green-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : <ArrowRight size={20} />}
                            {loading ? 'Processing...' : (mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Link')}
                        </button>
                    </form>

                    <div className="mt-8 text-center text-slate-400 text-sm font-medium">
                        {mode === 'login' ? (
                            <>
                                Don't have an account?{' '}
                                <button onClick={() => setMode('register')} className="text-bharat-green font-bold hover:underline">Register Now</button>
                            </>
                        ) : (
                            <>
                                Go back to{' '}
                                <button onClick={() => setMode('login')} className="text-bharat-green font-bold hover:underline">Sign In</button>
                            </>
                        )}
                    </div>
                </div>

                {/* Decorative elements */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-bharat-green/5 blur-3xl -mr-16 -mt-16 rounded-full" />
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/5 blur-3xl -ml-16 -mb-16 rounded-full" />
            </motion.div>
        </div>
    );
};

// Internal missing Icons
const CheckCircle = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
);

const MapPin = ({ className }: { className: string }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
    </svg>
);

const AlertCircle = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
);

export default Login;
