import React, { useState, useEffect } from 'react';
import { Trophy, Star, Filter, MapPin, Loader2 } from 'lucide-react';
import api from '../services/api';

interface Leader {
    rank: number;
    full_name: string;
    points: number;
    village: string;
    badges: string[];
}

const Leaderboard: React.FC = () => {
    const [filter, setFilter] = useState('Global');
    const [leaders, setLeaders] = useState<Leader[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaders = async () => {
            setLoading(true);
            try {
                const params = filter !== 'Global' ? { village: filter } : {};
                const response = await api.get('/gamification/leaderboard', { params });
                setLeaders(response.data);
            } catch (error) {
                console.error("Error fetching leaderboard:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchLeaders();
    }, [filter]);

    if (loading && leaders.length === 0) {
        return (
            <div className="h-full w-full flex items-center justify-center py-20">
                <Loader2 className="animate-spin text-bharat-green w-12 h-12" />
            </div>
        );
    }

    // If less than 3, we pad with empty objects for podium layout stability
    const topThree = leaders.slice(0, 3);
    const others = leaders.slice(3);

    return (
        <div className="space-y-8 max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-end gap-6">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <Trophy className="text-bharat-yellow w-8 h-8" />
                        <h2 className="text-3xl font-bold text-slate-900">Guardian Leaderboard</h2>
                    </div>
                    <p className="text-slate-500">Recognizing the top road safety champions across Bharat.</p>
                </div>

                <div className="flex bg-white p-1 rounded-2xl border border-slate-200 shadow-sm w-full md:w-auto overflow-x-auto">
                    {['Global', 'Rāmamangalam', 'Kochi', 'Aluva'].map(opt => (
                        <button
                            key={opt}
                            onClick={() => setFilter(opt)}
                            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${filter === opt ? 'bg-bharat-green text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
                        >
                            {opt}
                        </button>
                    ))}
                </div>
            </div>

            {/* Top 3 Podium */}
            {topThree.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-10 px-4 md:px-0">
                    {/* Rank 2 */}
                    {topThree[1] && (
                        <div className="order-2 md:order-1 bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-lg text-center relative mt-12 md:mt-0">
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2">
                                <div className="w-20 h-20 rounded-full border-4 border-slate-200 p-1 bg-white shadow-xl">
                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${topThree[1].full_name}`} className="w-full h-full rounded-full" />
                                </div>
                                <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center font-bold text-slate-600 border-2 border-white text-sm">2</div>
                            </div>
                            <h4 className="font-bold text-slate-800 mt-8 truncate">{topThree[1].full_name}</h4>
                            <p className="text-sm text-slate-400 font-medium">{topThree[1].village}</p>
                            <p className="text-xl font-black text-bharat-green mt-2">{topThree[1].points.toLocaleString()} pts</p>
                        </div>
                    )}

                    {/* Rank 1 */}
                    {topThree[0] && (
                        <div className="order-1 md:order-2 bg-slate-900 p-8 rounded-[3rem] shadow-2xl text-center relative md:scale-110 z-10">
                            <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                                <div className="w-24 h-24 rounded-full border-4 border-bharat-yellow p-1 bg-white shadow-2xl">
                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${topThree[0].full_name}`} className="w-full h-full rounded-full" />
                                </div>
                                <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-bharat-yellow rounded-full flex items-center justify-center font-bold text-slate-900 border-4 border-slate-900">1</div>
                            </div>
                            <h4 className="font-bold text-white mt-10 text-xl truncate">{topThree[0].full_name}</h4>
                            <p className="text-sm text-slate-400 font-medium">{topThree[0].village}</p>
                            <div className="mt-4 inline-flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full">
                                <Star size={16} className="text-bharat-yellow fill-bharat-yellow" />
                                <span className="font-black text-bharat-yellow text-2xl">{topThree[0].points.toLocaleString()}</span>
                            </div>
                        </div>
                    )}

                    {/* Rank 3 */}
                    {topThree[2] && (
                        <div className="order-3 bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-lg text-center relative mt-12 md:mt-0">
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2">
                                <div className="w-20 h-20 rounded-full border-4 border-orange-200 p-1 bg-white shadow-xl">
                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${topThree[2].full_name}`} className="w-full h-full rounded-full" />
                                </div>
                                <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-orange-200 rounded-full flex items-center justify-center font-bold text-orange-700 border-2 border-white text-sm">3</div>
                            </div>
                            <h4 className="font-bold text-slate-800 mt-8 truncate">{topThree[2].full_name}</h4>
                            <p className="text-sm text-slate-400 font-medium">{topThree[2].village}</p>
                            <p className="text-xl font-black text-bharat-green mt-2">{topThree[2].points.toLocaleString()} pts</p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="py-20 text-center bg-white rounded-3xl border border-slate-100 italic text-slate-400">
                    No rankings for this region yet.
                </div>
            )}

            {/* List */}
            {others.length > 0 && (
                <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
                    {others.map((leader) => (
                        <div key={leader.rank} className="flex items-center justify-between p-5 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                            <div className="flex items-center gap-6">
                                <span className="w-6 text-center font-bold text-slate-400">#{leader.rank}</span>
                                <div className="w-12 h-12 rounded-full bg-slate-100 p-0.5">
                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${leader.full_name}`} className="w-full h-full rounded-full" />
                                </div>
                                <div>
                                    <h5 className="font-bold text-slate-800">{leader.full_name}</h5>
                                    <div className="flex items-center gap-1 text-xs text-slate-400">
                                        <MapPin size={12} />
                                        {leader.village}
                                        {leader.badges.length > 0 && (
                                            <span className="ml-2 px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full text-[10px] uppercase font-black tracking-tighter">
                                                {leader.badges[0]}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-slate-800">{leader.points.toLocaleString()}</p>
                                <p className="text-[10px] text-slate-400 font-bold tracking-tighter uppercase">Karma Points</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Leaderboard;
