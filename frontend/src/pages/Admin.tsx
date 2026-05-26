import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, CheckCircle, AlertCircle, Loader2, X, PlayCircle, Image as ImageIcon } from 'lucide-react';
import api from '../services/api';

const AdminPanel = () => {
    const [reports, setReports] = useState<any[]>([]);
    const [selectedMedia, setSelectedMedia] = useState<{url: string, type: string} | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchReports = async () => {
        try {
            setLoading(true);
            const res = await api.get('/admin/reports/pending');
            setReports(res.data);
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to load reports');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    const handleModerate = async (reportId: number, status: string) => {
        try {
            await api.post(`/admin/moderate/${reportId}?status=${status}`);
            fetchReports();
        } catch (err: any) {
            alert('Failed to update report status');
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <Loader2 className="animate-spin text-bharat-green w-12 h-12" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex justify-center items-center py-20 text-red-500 font-bold">
                <AlertCircle className="w-6 h-6 mr-2" />
                {error}
            </div>
        );
    }

    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <Shield className="text-bharat-green w-8 h-8" />
                Official Admin Panel
            </h2>
            <p className="text-slate-500">Manage reported incidents and verify/resolve them.</p>

            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-6">
                    <h3 className="text-xl font-bold text-slate-800 mb-4">Pending Reports ({reports.length})</h3>
                    <div className="space-y-4">
                        {reports.length === 0 ? (
                            <p className="text-slate-500 italic">No pending reports at the moment.</p>
                        ) : (
                            reports.map(report => (
                                <div key={report.id} className="p-4 border border-slate-100 rounded-2xl flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-xs font-black uppercase tracking-wider px-2 py-1 bg-orange-100 text-orange-600 rounded-lg">
                                                {report.type}
                                            </span>
                                            <span className="font-bold text-slate-800">{report.subtype}</span>
                                        </div>
                                        <p className="text-sm text-slate-600 mb-2">{report.description}</p>
                                        <div className="text-xs text-slate-400 font-medium">
                                            Loc: {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
                                            {report.violator_vehicle_number && (
                                                <span className="ml-3 px-2 py-0.5 bg-red-50 text-red-600 rounded-md border border-red-100 font-bold">
                                                    Violator: {report.violator_vehicle_number}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 flex-wrap justify-end">
                                        {report.media_url && (
                                            <button
                                                onClick={() => setSelectedMedia({ url: report.media_url, type: report.media_type || 'image' })}
                                                className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-200 transition flex items-center gap-2"
                                            >
                                                {report.media_type === 'video' ? <PlayCircle size={16} /> : <ImageIcon size={16} />}
                                                View Evidence
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleModerate(report.id, 'resolved')}
                                            className="px-4 py-2 bg-bharat-green text-white text-sm font-bold rounded-xl hover:bg-green-700 transition"
                                        >
                                            Mark Resolved
                                        </button>
                                        <button
                                            onClick={() => handleModerate(report.id, 'rejected')}
                                            className="px-4 py-2 bg-red-50 text-red-600 text-sm font-bold rounded-xl hover:bg-red-100 transition"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {selectedMedia && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4"
                        onClick={() => setSelectedMedia(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-[2rem] overflow-hidden max-w-4xl w-full flex flex-col shadow-2xl"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between p-4 border-b border-slate-100">
                                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                    {selectedMedia.type === 'video' ? <PlayCircle className="text-bharat-green" /> : <ImageIcon className="text-bharat-green" />}
                                    Evidence Media
                                </h3>
                                <button
                                    onClick={() => setSelectedMedia(null)}
                                    className="p-2 hover:bg-slate-100 rounded-xl transition text-slate-500 hover:text-red-500"
                                >
                                    <X size={24} />
                                </button>
                            </div>
                            <div className="bg-black/5 flex items-center justify-center p-4 min-h-[300px] max-h-[70vh] overflow-hidden relative">
                                {selectedMedia.type === 'video' ? (
                                    <video
                                        src={`http://localhost:8000${selectedMedia.url}`}
                                        controls
                                        autoPlay
                                        className="w-full h-full max-h-[65vh] object-contain rounded-xl"
                                    />
                                ) : (
                                    <img
                                        src={`http://localhost:8000${selectedMedia.url}`}
                                        alt="Evidence"
                                        className="w-full h-full max-h-[65vh] object-contain rounded-xl"
                                    />
                                )}
                            </div>
                            <div className="p-4 bg-slate-50 flex justify-end">
                                <button
                                    onClick={() => setSelectedMedia(null)}
                                    className="px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition"
                                >
                                    Close Viewer
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default AdminPanel;
