import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
    Shield,
    Map as MapIcon,
    Upload,
    Trophy,
    Settings,
    Bell,
    Menu,
    X,
    AlertTriangle,
    Award,
    BookOpen,
    LogOut,
    UserCircle,
    ShoppingBag,
    Siren
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Dashboard from './pages/Dashboard';
import ReportHazard from './pages/ReportHazard';
import MapView from './pages/MapView';
import Leaderboard from './pages/Leaderboard';
import Quiz from './pages/Quiz';
import Login from './pages/Login';
import Marketplace from './pages/Marketplace';
import EmergencyResponse from './pages/EmergencyResponse';
import AdminPanel from './pages/Admin';
import api from './services/api';

const App: React.FC = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const [isAuthenticated, setIsAuthenticated] = useState(!!sessionStorage.getItem('token'));
    const [emergency, setEmergency] = useState<any>(null);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const checkAuth = async () => {
            const token = sessionStorage.getItem('token');
            if (!token) {
                setIsAuthenticated(false);
                setUser(null);
                return;
            }

            try {
                const res = await api.get('/auth/me');
                setUser(res.data);
                setIsAuthenticated(true);
            } catch (err) {
                console.error("Auth sync error", err);
                sessionStorage.removeItem('token');
                setIsAuthenticated(false);
                setUser(null);
                navigate('/login');
            }
        };

        checkAuth();

        window.addEventListener('refresh-user', checkAuth);

        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const socket = new WebSocket(`${wsProtocol}//${window.location.host}/ws/alerts`);
        socket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.event === 'EMERGENCY_ALERT') setEmergency(data);
            } catch (e) {
                console.error("WS parse error", e);
            }
        };

        return () => {
            socket.close();
            window.removeEventListener('refresh-user', checkAuth);
        };
    }, [navigate]);

    const handleLogout = () => {
        sessionStorage.removeItem('token');
        setIsAuthenticated(false);
        navigate('/login');
    };

    const navItems = [
        { name: 'Dashboard', path: '/', icon: Shield },
        { name: 'Hazard Map', path: '/map', icon: MapIcon },
        { name: 'Report', path: '/report', icon: Upload },
        { name: 'Marketplace', path: '/market', icon: ShoppingBag },
        { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
        { name: 'Road Quiz', path: '/quiz', icon: BookOpen },
        { name: 'Emergency', path: '/emergency', icon: Siren, emergency: true },
    ];

    if (user?.role === 'admin') {
        navItems.push({ name: 'Admin Panel', path: '/admin', icon: Shield });
    }

    if (!isAuthenticated && location.pathname !== '/login') {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
            {isAuthenticated && (
                <aside className="hidden md:flex w-64 flex-col bg-white border-r border-slate-200 sticky top-0 h-screen">
                    <div className="p-6 flex items-center gap-3">
                        <div className="bg-bharat-green p-2 rounded-lg">
                            <Shield className="text-white w-6 h-6" />
                        </div>
                        <h1 className="font-bold text-xl tracking-tight text-slate-800">
                            CrowdSafe <span className="text-bharat-green block text-xs">SENTINEL • BHARAT</span>
                        </h1>
                    </div>

                    <nav className="flex-1 px-4 space-y-2 mt-4">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = location.pathname === item.path;
                            const isEmergency = (item as any).emergency;
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                                        ? isEmergency
                                            ? 'bg-red-500 text-white shadow-lg shadow-red-900/20'
                                            : 'bg-bharat-green text-white shadow-lg shadow-green-900/10'
                                        : isEmergency
                                            ? 'text-red-500 hover:bg-red-50 font-semibold'
                                            : 'text-slate-500 hover:bg-slate-100'
                                        }`}
                                >
                                    <Icon size={20} />
                                    <span className="font-medium">{item.name}</span>
                                    {isEmergency && !isActive && (
                                        <span className="ml-auto w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="p-4 mt-auto space-y-2">
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors font-medium"
                        >
                            <LogOut size={20} />
                            Logout
                        </button>
                        <div className="bg-slate-900 rounded-[2rem] p-5 text-white relative overflow-hidden group border border-white/5">
                            <div className="relative z-10 space-y-4">
                                <div>
                                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Guardian Rank</p>
                                    <p className="text-lg font-black text-bharat-yellow">#{user?.rank || '---'} {user?.village || 'Bharat'}</p>
                                </div>
                                <div className="flex justify-between items-end">
                                    <div>
                                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Points</p>
                                        <p className="text-xl font-black">{user?.points?.toLocaleString() || 0}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] text-emerald-400 font-black uppercase tracking-widest">Bounty</p>
                                        <p className="text-xl font-black text-emerald-400">₹{user?.cash_balance || 0}</p>
                                    </div>
                                </div>
                                <div className="pt-2">
                                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                                        <div className="h-full bg-bharat-green w-3/4 rounded-full shadow-[0_0_8px_rgba(76,175,80,0.5)]" />
                                    </div>
                                    <p className="text-[8px] mt-1.5 text-slate-500 font-bold uppercase tracking-tighter">Next Level: Professional Sentinel</p>
                                </div>
                            </div>
                            <Award className="absolute -right-2 -bottom-2 w-16 h-16 text-white/5 group-hover:rotate-12 transition-transform" />
                        </div>
                    </div>
                </aside>
            )}

            {isAuthenticated && (
                <header className="md:hidden bg-white border-b border-slate-200 p-4 sticky top-0 z-50 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Shield className="text-bharat-green w-6 h-6" />
                        <span className="font-bold text-slate-800">CrowdSafe</span>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
                        {isMobileMenuOpen ? <X /> : <Menu />}
                    </button>
                </header>
            )}

            {isAuthenticated && isMobileMenuOpen && (
                <div className="md:hidden fixed inset-0 z-40 bg-white/95 backdrop-blur-md pt-20 px-6">
                    <nav className="space-y-4">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="flex items-center gap-4 text-xl font-semibold text-slate-800 p-4 rounded-2xl border border-slate-100 shadow-sm"
                            >
                                <item.icon size={24} className="text-bharat-green" />
                                {item.name}
                            </Link>
                        ))}
                    </nav>
                </div>
            )}

            <main className="flex-1 overflow-y-auto w-full relative">
                <AnimatePresence>
                    {emergency && (
                        <motion.div
                            initial={{ y: -100, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -100, opacity: 0 }}
                            className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-lg bg-slate-900 text-white p-6 rounded-[2rem] shadow-2xl border border-red-500/50 flex items-center gap-4"
                        >
                            <div className="bg-red-500 p-3 rounded-2xl animate-pulse">
                                <AlertTriangle className="text-white w-8 h-8" />
                            </div>
                            <div className="flex-1">
                                <h4 className="font-black text-red-500 tracking-tight uppercase text-xs">Emergency SOS</h4>
                                <p className="font-bold text-sm leading-tight">{emergency.description}</p>
                                <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold tracking-widest">Nearby Rāmamangalam • {emergency.latitude.toFixed(2)}, {emergency.longitude.toFixed(2)}</p>
                            </div>
                            <button
                                onClick={() => setEmergency(null)}
                                className="bg-white/10 p-2 rounded-xl hover:bg-white/20 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
                {isAuthenticated && (
                    <header className="hidden md:flex h-16 bg-white/80 backdrop-blur-sm border-b border-slate-200 items-center justify-between px-8 sticky top-0 z-30">
                        <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <span>Pages</span>
                            <span>/</span>
                            <span className="text-slate-800 font-medium">
                                {navItems.find(i => i.path === location.pathname)?.name || 'Dashboard'}
                            </span>
                        </div>
                        <div className="flex items-center gap-4">
                            <button className="p-2 text-slate-400 hover:text-bharat-green transition-colors relative">
                                <Bell size={20} />
                                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                            </button>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-500">Bharatiya #209</span>
                                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-bharat-green to-emerald-400 flex items-center justify-center text-white font-bold text-xs ring-2 ring-white shadow-sm">
                                    KV
                                </div>
                            </div>
                        </div>
                    </header>
                )}

                <div className={`${isAuthenticated ? 'p-4 md:p-8' : ''} max-w-7xl mx-auto`}>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/report" element={<ReportHazard />} />
                        <Route path="/map" element={<MapView />} />
                        <Route path="/leaderboard" element={<Leaderboard />} />
                        <Route path="/quiz" element={<Quiz />} />
                        <Route path="/market" element={<Marketplace />} />
                        <Route path="/emergency" element={<EmergencyResponse user={user} />} />
                        <Route path="/admin" element={
                            user === null ? (
                                <div className="flex justify-center py-20"><span className="text-slate-500 font-bold">Verifying Access...</span></div>
                            ) : user.role === 'admin' ? (
                                <AdminPanel />
                            ) : (
                                <Navigate to="/" replace />
                            )
                        } />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </div>
            </main>

            {isAuthenticated && (
                <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around p-3 z-50">
                    {navItems.slice(0, 4).map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link key={item.path} to={item.path} className={`flex flex-col items-center gap-1 ${isActive ? 'text-bharat-green' : 'text-slate-400'}`}>
                                <Icon size={20} />
                                <span className="text-[10px] font-medium">{item.name}</span>
                            </Link>
                        );
                    })}
                </nav>
            )}
        </div>
    );
};

export default App;
