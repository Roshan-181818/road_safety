import React, { useState, useEffect } from 'react';
import { ShoppingBag, Star, Zap, Shield, Gift, ArrowRight, Loader2, CheckCircle, Ticket } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';

const Marketplace: React.FC = () => {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [buying, setBuying] = useState<number | null>(null);
    const [voucher, setVoucher] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const items = [
        { id: 1, name: 'Amazon Gift Card (₹200)', points: 500, icon: Gift, color: 'text-blue-500', bg: 'bg-blue-50', description: 'Redeemable for any product on Amazon India.' },
        { id: 2, name: 'Swiggy Food Voucher (₹150)', points: 400, icon: ShoppingBag, color: 'text-orange-600', bg: 'bg-orange-50', description: 'Get a discount on your next food delivery.' },
        { id: 3, name: 'Uber/Ola Ride Discount', points: 300, icon: Zap, color: 'text-yellow-600', bg: 'bg-yellow-50', description: 'Get ₹100 off your next cab or auto ride.' },
        { id: 4, name: 'Premium Helmet Voucher', points: 1000, icon: Shield, color: 'text-purple-600', bg: 'bg-purple-50', description: 'Get 50% off on ISI certified helmets at partnered stores.' },
        { id: 5, name: 'Free Coffee Ticket', points: 150, icon: Ticket, color: 'text-teal-600', bg: 'bg-teal-50', description: 'Enjoy a free hot beverage at local cafes.' },
        { id: 6, name: 'Fuel Coupon (₹500)', points: 1500, icon: Gift, color: 'text-bharat-green', bg: 'bg-green-50', description: 'Redeemable at any major fuel station in Bharat.' },
        { id: 7, name: 'BookMyShow Movie Voucher', points: 800, icon: Star, color: 'text-red-500', bg: 'bg-red-50', description: 'Get ₹250 off on movie ticket bookings.' },
    ];

    useEffect(() => {
        fetchUser();
    }, []);

    const fetchUser = async () => {
        try {
            const res = await api.get('/auth/me');
            setUser(res.data);
        } catch (e) { } finally {
            setLoading(false);
        }
    };

    const handlePurchase = async (item: any) => {
        if (!user || user.points < item.points) {
            setError("Insufficient Karma Points. Keep reporting road hazards to earn more!");
            setTimeout(() => setError(null), 3000);
            return;
        }

        setBuying(item.id);
        try {
            const res = await api.post('/gamification/purchase', {
                item_id: item.id,
                points_required: item.points
            });
            setVoucher(res.data.voucher_code);
            setUser({ ...user, points: res.data.remaining_points });
            window.dispatchEvent(new Event('refresh-user'));
        } catch (e: any) {
            setError(e.response?.data?.detail || "Purchase failed.");
            setTimeout(() => setError(null), 3000);
        } finally {
            setBuying(null);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-8"
        >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
                        <ShoppingBag className="text-bharat-green" size={32} />
                        Sentinel Marketplace
                    </h2>
                    <p className="text-slate-500 mt-1">Convert your Hard-earned Karma Points into real-world value.</p>
                </div>
                <div className="bg-slate-900 px-6 py-3 rounded-2xl text-white">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Your Points</p>
                    <p className="text-2xl font-black text-bharat-yellow">
                        {loading ? '---' : user?.points?.toLocaleString() || 0}
                    </p>
                </div>
            </div>

            {error && (
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-orange-50 border-l-4 border-orange-500 text-orange-700 text-sm font-bold rounded-r-xl"
                >
                    ⚠️ {error}
                </motion.div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {items.map((item) => {
                    const Icon = item.icon;
                    const isBuying = buying === item.id;
                    const isDisabled = (user?.points || 0) < item.points;

                    return (
                        <div key={item.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl hover:scale-[1.02] transition-all group relative overflow-hidden">
                            <div className={`${item.bg} p-4 rounded-3xl w-fit mb-6 transition-transform group-hover:rotate-6`}>
                                <Icon className={`${item.color} w-8 h-8`} />
                            </div>
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="text-xl font-black text-slate-800 tracking-tight">{item.name}</h3>
                                <div className="text-right">
                                    <p className={`text-sm font-black underline underline-offset-4 ${isDisabled ? 'text-slate-300' : 'text-bharat-green underline-green-200'}`}>
                                        {item.points} pts
                                    </p>
                                </div>
                            </div>
                            <p className="text-slate-500 text-sm leading-relaxed mb-6">{item.description}</p>
                            <button
                                onClick={() => handlePurchase(item)}
                                disabled={isBuying}
                                className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${isDisabled
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : 'bg-slate-900 text-white hover:bg-bharat-green'
                                    }`}
                            >
                                {isBuying ? <Loader2 size={18} className="animate-spin" /> : <>Purchase Item <ArrowRight size={18} /></>}
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="bg-gradient-to-tr from-bharat-green/10 to-emerald-400/10 p-12 rounded-[3.5rem] border border-bharat-green/5 text-center space-y-4">
                <ShoppingBag className="mx-auto text-bharat-green mb-2" size={48} />
                <h3 className="text-2xl font-bold text-slate-800">More Rewards Coming Soon!</h3>
                <p className="text-slate-500 max-w-sm mx-auto">We are partnering with local Bharat brands to bring more value to your safety contributions.</p>
            </div>

            <AnimatePresence>
                {voucher && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="bg-white p-10 rounded-[3rem] shadow-2xl max-w-md w-full text-center space-y-6"
                        >
                            <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto">
                                <CheckCircle className="text-bharat-green w-10 h-10" />
                            </div>
                            <div>
                                <h3 className="text-3xl font-black text-slate-800">Purchase Successful!</h3>
                                <p className="text-slate-500 mt-2">Redeem this code at any participating store.</p>
                            </div>
                            <div className="bg-slate-100 p-6 rounded-3xl border-2 border-dashed border-slate-300 relative group">
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Your Voucher Code</p>
                                <p className="text-4xl font-black text-slate-800 tracking-tighter">{voucher}</p>
                                <Ticket className="absolute -right-2 -bottom-2 w-16 h-16 text-slate-200 rotation-12" />
                            </div>
                            <button
                                onClick={() => setVoucher(null)}
                                className="w-full py-4 bg-bharat-green text-white rounded-2xl font-bold shadow-xl shadow-green-900/20"
                            >
                                Close & Continue Shopping
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default Marketplace;
