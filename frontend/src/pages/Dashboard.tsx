import React, { useState, useEffect } from 'react';
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    TrendingUp,
    MapPin,
    Eye,
    ArrowRight,
    LucideIcon,
    Loader2,
    Shield,
    User
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../services/api';

interface Stat {
    label: string;
    value: string;
    icon: LucideIcon;
    color: string;
    bg: string;
}

interface ReportData {
    id: number;
    subtype: string;
    description: string;
    latitude: number;
    longitude: number;
    status: string;
    created_at: string;
    type: string;
}

const formatDistanceToNow = (dateStr: string) => {
    try {
        const date = new Date(dateStr);
        const now = new Date();
        const diffInMs = now.getTime() - date.getTime();
        const diffInMins = Math.floor(diffInMs / (1000 * 60));
        const diffInHours = Math.floor(diffInMins / 60);
        const diffInDays = Math.floor(diffInHours / 24);

        if (diffInMins < 60) return `${diffInMins} mins ago`;
        if (diffInHours < 24) return `${diffInHours} hours ago`;
        return `${diffInDays} days ago`;
    } catch (e) {
        return 'Recent';
    }
};

const Dashboard: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [statsData, setStatsData] = useState({ total_reports: 0, verified_hazards: 0, resolved: 0, growth: '+0%' });
    const [recentReports, setRecentReports] = useState<ReportData[]>([]);
    const [myReports, setMyReports] = useState<ReportData[]>([]);
    const [topContributor, setTopContributor] = useState<any>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, recentRes, leaderboardRes, myReportsRes] = await Promise.all([
                    api.get('/reports/stats'),
                    api.get('/reports/recent'),
                    api.get('/gamification/leaderboard'),
                    api.get('/reports/my-reports')
                ]);

                setStatsData(statsRes.data);
                setRecentReports(recentRes.data);
                setMyReports(myReportsRes.data);
                if (leaderboardRes.data.length > 0) {
                    setTopContributor(leaderboardRes.data[0]);
                }
            } catch (error) {
                console.error("Error fetching dashboard data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const myTotal = myReports.length;
    const myResolved = myReports.filter(r => r.status === 'resolved').length;

    const stats: Stat[] = [
        { label: 'Total Reports', value: statsData.total_reports.toString(), icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-50' },
        { label: 'Total Resolved', value: statsData.resolved.toString(), icon: Clock, color: 'text-blue-500', bg: 'bg-blue-50' },
        { label: 'My Reports', value: myTotal.toString(), icon: User, color: 'text-indigo-500', bg: 'bg-indigo-50' },
        { label: 'My Resolved', value: myResolved.toString(), icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    ];

    if (loading) {
        return (
            <div className="h-full w-full flex items-center justify-center py-20">
                <Loader2 className="animate-spin text-bharat-green w-12 h-12" />
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Bharatathinte Road Surakshitham</h2>
                    <p className="text-slate-500 mt-1">Safeguarding Bharat's roads together, one report at a time.</p>
                </div>
                <div className="flex gap-2">
                    <button className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm">
                        Download Report
                    </button>
                    <button className="px-4 py-2 bg-bharat-green text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-all shadow-md shadow-green-900/10">
                        Export Data
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, i) => {
                    const IconComp = stat.icon;
                    return (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            key={stat.label}
                            className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow"
                        >
                            <div className={`p-3 rounded-2xl ${stat.bg} w-fit mb-4`}>
                                <IconComp className={`${stat.color} w-6 h-6`} />
                            </div>
                            <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
                            <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
                        </motion.div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Alerts Feed */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold text-slate-800">Live Hazard Feed</h3>
                        <button className="text-bharat-green text-sm font-semibold flex items-center gap-1 hover:underline">
                            View all <ArrowRight size={16} />
                        </button>
                    </div>

                    <div className="space-y-4">
                        {recentReports.length > 0 ? recentReports.map((alert) => (
                            <div key={alert.id} className="group bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-start gap-4 hover:border-bharat-green/30 transition-all">
                                <div className={`mt-1 p-2 rounded-xl ${alert.type === 'accident' ? 'bg-red-100 text-red-600 animate-pulse' : alert.status === 'verified' ? 'bg-green-50 text-bharat-green' : 'bg-orange-50 text-orange-500'}`}>
                                    {alert.type === 'accident' ? <Shield size={20} /> : <AlertCircle size={20} />}
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <div className="flex flex-col">
                                            <h4 className={`font-bold transition-colors ${alert.type === 'accident' ? 'text-red-600' : 'text-slate-800 group-hover:text-bharat-green'}`}>{alert.subtype}</h4>
                                            <p className="text-xs text-slate-400 line-clamp-1">{alert.description}</p>
                                        </div>
                                        <span className={`text-[10px] uppercase font-black tracking-wider px-2 py-1 rounded-lg ${alert.type === 'accident' ? 'bg-red-600 text-white shadow-lg shadow-red-200' : 'bg-slate-100 text-slate-500'}`}>
                                            {alert.type}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-4 mt-2">
                                        <div className="flex items-center gap-1 text-xs text-slate-500">
                                            <MapPin size={14} />
                                            Bharat {alert.latitude.toFixed(2)}, {alert.longitude.toFixed(2)}
                                        </div>
                                        <div className="flex items-center gap-1 text-xs text-slate-500">
                                            <Clock size={14} />
                                            {formatDistanceToNow(alert.created_at)}
                                        </div>
                                    </div>
                                </div>
                                <button className="p-2 text-slate-300 hover:text-bharat-green hover:bg-green-50 rounded-xl transition-all">
                                    <Eye size={20} />
                                </button>
                            </div>
                        )) : (
                            <div className="p-12 text-center bg-white rounded-3xl border border-slate-100 italic text-slate-400">
                                No recent reports found.
                            </div>
                        )}
                    </div>
                </div>

                {/* Community Highlights */}
                <div className="space-y-4">
                    <h3 className="text-xl font-bold text-slate-800">Community Stars</h3>
                    <div className="bg-slate-900 rounded-[2rem] p-6 text-white overflow-hidden relative">
                        {topContributor ? (
                            <div className="relative z-10 space-y-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-full border-2 border-bharat-yellow p-1 bg-white">
                                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${topContributor.full_name}`} alt="User" className="w-full h-full rounded-full object-cover" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold">{topContributor.full_name}</h4>
                                        <p className="text-xs text-slate-400">{topContributor.village} #1 Contributor</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white/10 p-3 rounded-2xl">
                                        <p className="text-xs text-slate-400">Points</p>
                                        <p className="text-xl font-bold">{topContributor.points.toLocaleString()}</p>
                                    </div>
                                    <div className="bg-white/10 p-3 rounded-2xl">
                                        <p className="text-xs text-slate-400">Badges</p>
                                        <p className="text-xl font-bold">{topContributor.badges.length}</p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between text-xs text-bharat-yellow font-semibold">
                                    <span>Legend Status</span>
                                    <span>Active</span>
                                </div>
                                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-bharat-yellow w-[85%] rounded-full shadow-[0_0_10px_rgba(251,192,45,0.5)]" />
                                </div>
                            </div>
                        ) : (
                            <div className="py-20 text-center italic text-slate-600">No champions yet.</div>
                        )}
                        {/* Background elements */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-bharat-green/20 blur-3xl -mr-16 -mt-16 rounded-full" />
                        <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-500/10 blur-2xl -ml-12 -mb-12 rounded-full" />
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default Dashboard;
