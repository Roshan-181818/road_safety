import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap, useMapEvents
} from 'react-leaflet';
import {
    Siren,
    Navigation,
    Bell,
    Shield,
    AlertTriangle,
    MapPin,
    Zap,
    Volume2,
    Stethoscope,
    Radio,
    Activity,
    CheckCircle,
    X,
    Play,
    Square,
    ChevronRight,
    AlertCircle,
    Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import L from 'leaflet';
import { io } from 'socket.io-client';

// Custom Marker Icons (Leaflet fix)
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

// Initialize Socket
const socket = io('http://localhost:8001', { transports: ['websocket', 'polling'] });

// ─── Types ───────────────────────────────────────────────────────────────────
interface Position { lat: number; lng: number; }
interface Signal {
    id: string;
    name: string;
    lat: number;
    lng: number;
    state: 'normal' | 'priority' | 'red';
}
interface TrafficArea {
    id: string;
    lat: number;
    lng: number;
    level: 'crowded' | 'moderate';
    name: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const INITIAL_POS: Position = { lat: 10.850, lng: 76.265 };

const MOCK_HOSPITALS = [
    { id: 'h1', name: 'Government Medical College, Thrissur', lat: 10.5276, lng: 76.2144 },
    { id: 'h2', name: 'Amala Institute of Medical Sciences', lat: 10.5412, lng: 76.2287 },
    { id: 'h3', name: 'Elite Mission Hospital', lat: 10.8502, lng: 76.2711 },
    { id: 'h4', name: 'Jubilee Mission Medical College', lat: 10.5276, lng: 76.2089 },
    { id: 'h5', name: 'Thrissur Heart Hospital', lat: 10.5190, lng: 76.2120 },
];

const MOCK_SIGNALS: Signal[] = [
    { id: 's1', name: 'Pattambi Highway Signal', lat: 10.7855, lng: 76.2549, state: 'normal' },
    { id: 's2', name: 'Shoranur Intersection', lat: 10.7210, lng: 76.2448, state: 'normal' },
    { id: 's3', name: 'Wadakkancherry Bypass', lat: 10.6566, lng: 76.2346, state: 'normal' },
    { id: 's4', name: 'Mundur Road Signal', lat: 10.5921, lng: 76.2245, state: 'normal' },
    { id: 's5', name: 'Thrissur City Entrance', lat: 10.5598, lng: 76.2195, state: 'normal' },
    { id: 's6', name: 'Downtown Medical Junction', lat: 10.5350, lng: 76.2160, state: 'normal' },
];

const MOCK_TRAFFIC_AREAS: TrafficArea[] = [
    { id: 't1', lat: 10.7500, lng: 76.2500, level: 'crowded', name: 'Shoranur Bottleneck' },
    { id: 't2', lat: 10.6800, lng: 76.2380, level: 'moderate', name: 'Wadakkancherry Zone' },
    { id: 't3', lat: 10.5800, lng: 76.2220, level: 'crowded', name: 'City Approach Congestion' },
];

// ─── Helper: Distance between two GPS coords (km) ────────────────────────────
function haversine(a: Position, b: Position): number {
    const R = 6371;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLng = (b.lng - a.lng) * Math.PI / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// ─── Sub-component: map click handler ────────────────────────────────────────
function MapClickHandler({ onPick }: { onPick: (pos: Position) => void }) {
    useMapEvents({ click(e) { onPick({ lat: e.latlng.lat, lng: e.latlng.lng }); } });
    return null;
}

// ─── Sub-component: Pan map when ambulance moves ──────────────────────────────
function MapFollower({ pos, active }: { pos: Position; active: boolean }) {
    const map = useMap();
    useEffect(() => {
        if (active) map.panTo([pos.lat, pos.lng], { animate: true });
    }, [pos, active]);
    return null;
}

// ─── Custom SVG Icons ─────────────────────────────────────────────────────────
const ambulanceIcon = L.divIcon({
    className: '',
    html: `<div style="background:#ef4444;border:3px solid white;border-radius:50%;width:40px;height:40px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 20px rgba(239,68,68,0.8);animation:pulse 1s infinite;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
            <path d="M14 6h-4v4H6v4h4v4h4v-4h4v-4h-4V6z"/>
        </svg>
    </div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
});

const hospitalIcon = L.divIcon({
    className: '',
    html: `<div style="background:#3b82f6;border:3px solid white;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 16px rgba(59,130,246,0.6);">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14H8v-2h4v2zm0-4H8v-2h4v2zm4 4h-2V13h-2v4H8V7h8v10zm0-8h-2V7h2v2zm2-2h-2V7h2v2z"/>
        </svg>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
});

function getSignalIcon(state: string) {
    const color = state === 'priority' ? '#22c55e' : state === 'red' ? '#ef4444' : '#f59e0b';
    const glow = state === 'priority' ? 'rgba(34,197,94,0.7)' : state === 'red' ? 'rgba(239,68,68,0.5)' : 'rgba(245,158,11,0.5)';
    const anim = state === 'priority' ? 'animation:pulse 0.6s infinite;' : '';
    return L.divIcon({
        className: '',
        html: `<div style="background:${color};border:2px solid white;border-radius:50%;width:24px;height:24px;box-shadow:0 0 14px ${glow};${anim}"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
    });
}

// ─── Main Component ───────────────────────────────────────────────────────────
const EmergencyResponse: React.FC<{ user: any }> = ({ user }) => {
    const [role, setRole] = useState<'ambulance' | 'traffic' | 'driver' | null>(null);

    const [ambulancePos, setAmbulancePos] = useState<Position>(INITIAL_POS);
    const [hospitalDest, setHospitalDest] = useState<typeof MOCK_HOSPITALS[0] | null>(null);
    const [customHospital, setCustomHospital] = useState('');
    const [signals, setSignals] = useState<Signal[]>(MOCK_SIGNALS);
    const [trafficAreas] = useState<TrafficArea[]>(MOCK_TRAFFIC_AREAS);
    const [routePath, setRoutePath] = useState<[number, number][]>([]);
    const [activeAlert, setActiveAlert] = useState<{ msg: string; dist: string } | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isMissionActive, setIsMissionActive] = useState(false);
    const [isPicking, setIsPicking] = useState(false);
    const [missionTime, setMissionTime] = useState(0);
    const [speed, setSpeed] = useState(0);
    const [distanceLeft, setDistanceLeft] = useState<number | null>(null);
    const [greenCount, setGreenCount] = useState(0);
    const [missionLog, setMissionLog] = useState<string[]>([]);
    const missionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const movementRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // ── Socket Setup ──────────────────────────────────────────────────────────
    useEffect(() => {
        socket.on('connect', () => setIsConnected(true));
        socket.on('disconnect', () => setIsConnected(false));
        socket.on('update_state', (data) => {
            if (data.ambulancePosition) setAmbulancePos(data.ambulancePosition);
            if (data.signals) setSignals(data.signals);
            if (data.hospitalDestination) {
                setHospitalDest(data.hospitalDestination);

                // Generate identical path for traffic controllers so the map line renders for everyone
                const dest = { lat: data.hospitalDestination.lat, lng: data.hospitalDestination.lng };
                const steps = 30;
                const path: [number, number][] = [];
                for (let i = 0; i <= steps; i++) {
                    path.push([
                        INITIAL_POS.lat + (dest.lat - INITIAL_POS.lat) * (i / steps),
                        INITIAL_POS.lng + (dest.lng - INITIAL_POS.lng) * (i / steps),
                    ]);
                }
                setRoutePath(path);
            }
        });
        socket.on('driver_alert', (data) => {
            if (role === 'driver') {
                setActiveAlert({ msg: data.message, dist: data.distance });
                setTimeout(() => setActiveAlert(null), 6000);
            }
        });
        return () => {
            socket.off('connect'); socket.off('disconnect');
            socket.off('update_state'); socket.off('driver_alert');
        };
    }, [role]);

    // ── Signal Green Corridor Logic ───────────────────────────────────────────
    const updateSignals = useCallback((pos: Position) => {
        setSignals(prev => {
            let greenTotal = 0;
            prev.forEach(s => {
                const dist = haversine(pos, { lat: s.lat, lng: s.lng }) * 1000; // meters
                // Wider detection radius since the journey is long
                if (dist < 4500) {
                    greenTotal++;
                    if (s.state !== 'priority') {
                        setMissionLog(log => [`🟢 ${s.name} turned GREEN`, ...log.slice(0, 9)]);
                    }
                }
            });
            setGreenCount(greenTotal);
            return prev; // Rely on backend socket "update_state" as the single source of truth for map colors
        });
    }, []);

    // ── Start Mission ─────────────────────────────────────────────────────────
    const startMission = () => {
        if (!hospitalDest) { alert('Please select a hospital destination first!'); return; }
        setIsMissionActive(true);
        setMissionTime(0);
        setMissionLog(['🚑 Mission started — Green Corridor ACTIVE']);
        socket.emit('set_hospital', hospitalDest);

        // Build simple straight-line route segments
        const dest = { lat: hospitalDest.lat, lng: hospitalDest.lng };
        const steps = 30;
        const path: [number, number][] = [];
        for (let i = 0; i <= steps; i++) {
            path.push([
                INITIAL_POS.lat + (dest.lat - INITIAL_POS.lat) * (i / steps),
                INITIAL_POS.lng + (dest.lng - INITIAL_POS.lng) * (i / steps),
            ]);
        }
        setRoutePath(path);

        // Mission timer
        missionTimerRef.current = setInterval(() => setMissionTime(t => t + 1), 1000);

        // Ambulance movement simulation
        let step = 0;
        movementRef.current = setInterval(() => {
            if (step >= path.length - 1) {
                stopMission();
                setMissionLog(log => ['✅ Arrived at ' + hospitalDest.name, ...log]);
                return;
            }
            step++;
            const newPos: Position = { lat: path[step][0], lng: path[step][1] };
            // Simulate speed variation
            const spd = 40 + Math.round(Math.random() * 30);
            setSpeed(spd);
            const totalDist = haversine(INITIAL_POS, dest);
            const traveled = haversine(INITIAL_POS, newPos);
            setDistanceLeft(Math.round((totalDist - traveled) * 1000));
            setAmbulancePos(newPos);
            updateSignals(newPos);
            socket.emit('update_ambulance', { pos: newPos });
        }, 800);
    };

    const stopMission = () => {
        setIsMissionActive(false);
        setSpeed(0);
        if (missionTimerRef.current) clearInterval(missionTimerRef.current);
        if (movementRef.current) clearInterval(movementRef.current);
        setSignals(prev => prev.map(s => ({ ...s, state: 'normal' as const })));
    };

    useEffect(() => {
        // Return clear function for unmount
        return () => {
            if (missionTimerRef.current) clearInterval(missionTimerRef.current);
            if (movementRef.current) clearInterval(movementRef.current);
        };
    }, []);

    // ── Format time ───────────────────────────────────────────────────────────
    const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    // ─────────────────────────────────────────────────────────────────────────
    // ROLE SELECTION SCREEN
    // ─────────────────────────────────────────────────────────────────────────
    if (!role) {
        return (
            <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 space-y-12">
                <div className="text-center space-y-3">
                    <motion.div
                        initial={{ scale: 0, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 200 }}
                        className="bg-gradient-to-br from-red-500 to-rose-600 w-24 h-24 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl shadow-red-500/40"
                    >
                        <Siren className="text-white w-12 h-12" />
                    </motion.div>
                    <motion.h2
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="text-4xl font-black text-slate-900"
                    >
                        Emergency System Control
                    </motion.h2>
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-slate-500 text-sm"
                    >
                        Live Backend:{' '}
                        {isConnected
                            ? <span className="text-green-500 font-bold">● Connected</span>
                            : <span className="text-orange-400 font-bold">◌ Offline (Demo Mode)</span>}
                    </motion.p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-5xl justify-items-center">
                    {user?.role === 'admin' ? (
                        <RoleCard
                            title="Traffic Control"
                            desc="Manual signal override, real-time monitoring & corridor management"
                            icon={<Shield />}
                            color="from-blue-500 to-indigo-600"
                            badge="AUTHORITY"
                            badgeColor="bg-blue-100 text-blue-600"
                            features={['Force green any signal', 'Monitor all intersections', 'Corridor visualization', 'Fleet status view']}
                            onClick={() => setRole('traffic')}
                        />
                    ) : (
                        <>
                            <RoleCard
                                title="Ambulance Driver"
                                desc="Set hospital destination, activate green corridor & track route on live map"
                                icon={<Stethoscope />}
                                color="from-red-500 to-rose-600"
                                badge="PRIMARY"
                                badgeColor="bg-red-100 text-red-600"
                                features={['Hospital location picker', 'Auto green signals', 'Live route tracking', 'Traffic zone avoidance']}
                                onClick={() => setRole('ambulance')}
                            />
                            <RoleCard
                                title="Driver / Public"
                                desc="Receive real-time emergency alerts and clear-path notifications"
                                icon={<Navigation />}
                                color="from-emerald-500 to-green-600"
                                badge="CIVILIAN"
                                badgeColor="bg-green-100 text-green-600"
                                features={['Emergency proximity alerts', 'Safe routing suggestions', 'Audio warnings', 'Real-time updates']}
                                onClick={() => setRole('driver')}
                            />
                        </>
                    )}
                </div>
            </div>
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MAP + PANEL VIEW
    // ─────────────────────────────────────────────────────────────────────────
    const mapCenter: [number, number] = [ambulancePos.lat, ambulancePos.lng];

    return (
        <div className="space-y-4">
            {/* ── Top Bar ── */}
            <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-2xl border shadow-sm">
                <button
                    onClick={() => { setRole(null); }}
                    className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400 hover:text-slate-700"
                    title="Back"
                >
                    <X size={20} />
                </button>
                <div>
                    <h2 className="text-xl font-black text-slate-800 capitalize flex items-center gap-2">
                        {role === 'ambulance' && <><Stethoscope size={18} className="text-red-500" /> Ambulance Driver Interface</>}
                        {role === 'traffic' && <><Shield size={18} className="text-blue-500" /> Traffic Control Interface</>}
                        {role === 'driver' && <><Navigation size={18} className="text-green-500" /> Driver Interface</>}
                    </h2>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-500' : 'bg-orange-400'}`} />
                        {isConnected ? 'Live Socket Connection' : 'Demo Mode — Simulated Data'}
                    </div>
                </div>

                {/* Ambulance Mission Controls */}
                {role === 'ambulance' && (
                    <div className="ml-auto flex flex-wrap items-center gap-3">
                        {isMissionActive ? (
                            <>
                                <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold">
                                    <Clock size={14} className="text-slate-400" />
                                    {fmt(missionTime)}
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 border border-green-200 rounded-xl text-sm font-bold">
                                    <Activity size={14} />
                                    {speed} km/h
                                </div>
                                {distanceLeft !== null && (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-sm font-bold">
                                        <Navigation size={14} />
                                        {distanceLeft > 1000 ? (distanceLeft / 1000).toFixed(1) + ' km' : distanceLeft + ' m'} left
                                    </div>
                                )}
                                <button
                                    onClick={stopMission}
                                    className="flex items-center gap-2 px-5 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl font-bold text-sm transition-all shadow-lg active:scale-95"
                                >
                                    <Square size={14} /> STOP MISSION
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={startMission}
                                disabled={!hospitalDest}
                                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg active:scale-95
                                    ${hospitalDest ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                            >
                                <Play size={14} /> START MISSION
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* ── Main Grid: Map + Panel ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* MAP */}
                <div className="lg:col-span-2 h-[580px] rounded-3xl overflow-hidden border-4 border-white shadow-2xl relative">
                    <MapContainer center={mapCenter} zoom={14} className="h-full w-full" zoomControl={true}>
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                        {/* Map follower */}
                        <MapFollower pos={ambulancePos} active={isMissionActive} />

                        {/* Hospital location picker */}
                        {isPicking && <MapClickHandler onPick={(pos) => {
                            setHospitalDest({ id: 'custom', name: customHospital || 'Custom Location', lat: pos.lat, lng: pos.lng });
                            setIsPicking(false);
                            setMissionLog(log => [`📍 Hospital set: ${customHospital || 'Custom'} (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})`, ...log]);
                        }} />}

                        {/* ── Crowded Traffic Areas ── */}
                        {trafficAreas.map(t => (
                            <React.Fragment key={t.id}>
                                <Circle
                                    center={[t.lat, t.lng]}
                                    radius={t.level === 'crowded' ? 3500 : 2500}
                                    pathOptions={{
                                        color: t.level === 'crowded' ? '#ef4444' : '#f97316',
                                        fillColor: t.level === 'crowded' ? '#ef4444' : '#f97316',
                                        fillOpacity: 0.18,
                                        weight: 2,
                                        dashArray: '6 4',
                                    }}
                                />
                                <Circle
                                    center={[t.lat, t.lng]}
                                    radius={600}
                                    pathOptions={{
                                        color: t.level === 'crowded' ? '#dc2626' : '#ea580c',
                                        fillColor: t.level === 'crowded' ? '#dc2626' : '#ea580c',
                                        fillOpacity: 0.6,
                                        weight: 0,
                                    }}
                                >
                                    <Popup>
                                        <div className="p-1">
                                            <p className="font-bold text-sm">{t.name}</p>
                                            <span className={`text-xs font-black ${t.level === 'crowded' ? 'text-red-600' : 'text-orange-500'}`}>
                                                {t.level.toUpperCase()} TRAFFIC
                                            </span>
                                        </div>
                                    </Popup>
                                </Circle>
                            </React.Fragment>
                        ))}

                        {/* ── Route Polyline ── */}
                        {routePath.length > 0 && (
                            <>
                                {/* Background glow */}
                                <Polyline
                                    positions={routePath}
                                    pathOptions={{ color: '#3b82f6', weight: 10, opacity: 0.15 }}
                                />
                                {/* Main route */}
                                <Polyline
                                    positions={routePath}
                                    pathOptions={{
                                        color: '#3b82f6',
                                        weight: 4,
                                        opacity: 0.9,
                                        dashArray: isMissionActive ? undefined : '8 6',
                                    }}
                                />
                            </>
                        )}

                        {/* ── Traffic Signals ── */}
                        {signals.map(s => (
                            <Marker key={s.id} position={[s.lat, s.lng]} icon={getSignalIcon(s.state)}>
                                <Popup>
                                    <div className="p-1 min-w-[120px]">
                                        <p className="font-bold text-sm mb-1">{s.name}</p>
                                        <div className={`px-2 py-0.5 rounded-md text-white text-[10px] font-black text-center
                                            ${s.state === 'priority' ? 'bg-green-500' : s.state === 'red' ? 'bg-red-500' : 'bg-amber-400'}`}>
                                            {s.state === 'priority' ? '🟢 GREEN — CORRIDOR' : s.state === 'red' ? '🔴 RED — HOLD' : '🟡 NORMAL'}
                                        </div>
                                    </div>
                                </Popup>
                                {s.state === 'priority' && (
                                    <Circle
                                        center={[s.lat, s.lng]}
                                        radius={180}
                                        pathOptions={{ color: '#22c55e', fillColor: '#22c55e', fillOpacity: 0.12, weight: 2 }}
                                    />
                                )}
                            </Marker>
                        ))}

                        {/* ── Ambulance Marker ── */}
                        <Marker position={[ambulancePos.lat, ambulancePos.lng]} icon={ambulanceIcon}>
                            <Popup>
                                <div className="p-1 font-bold text-red-600">🚑 Active Emergency Unit</div>
                            </Popup>
                        </Marker>

                        {/* ── Hospital Destination Marker ── */}
                        {hospitalDest && (
                            <Marker position={[hospitalDest.lat, hospitalDest.lng]} icon={hospitalIcon}>
                                <Popup>
                                    <div className="p-1">
                                        <p className="font-bold text-blue-600">🏥 Destination</p>
                                        <p className="text-sm">{hospitalDest.name}</p>
                                    </div>
                                </Popup>
                            </Marker>
                        )}
                    </MapContainer>

                    {/* Map Legend */}
                    <div className="absolute bottom-4 left-4 z-[1000] bg-white/90 backdrop-blur border border-slate-200 rounded-2xl p-3 shadow-lg text-xs space-y-1.5">
                        <p className="font-black text-slate-600 mb-2 uppercase tracking-wide text-[10px]">Map Legend</p>
                        <LegendItem color="#ef4444" label="Crowded Zone" />
                        <LegendItem color="#f97316" label="Moderate Traffic" />
                        <LegendItem color="#22c55e" label="Green Signal (Corridor)" />
                        <LegendItem color="#f59e0b" label="Normal Signal" />
                        <LegendItem color="#ef4444" label="Red Signal (Hold)" />
                        <LegendItem color="#3b82f6" label="Ambulance Route" />
                    </div>

                    {/* Driver Alert Banner */}
                    <AnimatePresence>
                        {activeAlert && role === 'driver' && (
                            <motion.div
                                initial={{ y: -100, opacity: 0 }}
                                animate={{ y: 20, opacity: 1 }}
                                exit={{ y: -100, opacity: 0 }}
                                className="absolute inset-x-4 top-0 z-[1000] bg-gradient-to-r from-red-600 to-rose-700 border-4 border-white p-5 rounded-[2rem] shadow-2xl flex items-center gap-5"
                            >
                                <div className="bg-white p-3 rounded-2xl text-red-600 animate-bounce flex-shrink-0">
                                    <Volume2 size={28} />
                                </div>
                                <div>
                                    <h4 className="text-2xl font-black text-white leading-tight">
                                        AMBULANCE {activeAlert.dist}
                                    </h4>
                                    <p className="text-white/90 font-bold text-sm">{activeAlert.msg}</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Map click instruction */}
                    {isPicking && (
                        <div className="absolute inset-x-4 top-4 z-[1000] bg-slate-900/90 text-white p-3 rounded-2xl text-sm font-bold text-center flex items-center justify-center gap-2">
                            <MapPin size={16} className="text-yellow-400" /> Click anywhere on the map to set hospital location
                        </div>
                    )}
                </div>

                {/* ── SIDE PANEL ── */}
                <div className="space-y-4 overflow-y-auto max-h-[580px] pr-1">

                    {/* AMBULANCE PANEL */}
                    {role === 'ambulance' && (
                        <>
                            {/* Hospital Selector */}
                            <div className="bg-white p-5 rounded-[2rem] border shadow-sm space-y-4">
                                <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
                                    <Activity size={18} className="text-blue-500" />
                                    SET HOSPITAL DESTINATION
                                </div>

                                <div className="space-y-2">
                                    {MOCK_HOSPITALS.map(h => (
                                        <button
                                            key={h.id}
                                            onClick={() => {
                                                if (!isMissionActive) {
                                                    setHospitalDest(h);
                                                    setMissionLog(log => [`🏥 Hospital selected: ${h.name}`, ...log]);
                                                }
                                            }}
                                            disabled={isMissionActive}
                                            className={`w-full text-left px-4 py-3 rounded-xl text-sm transition-all border flex items-start gap-3
                                                ${hospitalDest?.id === h.id
                                                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold shadow-sm'
                                                    : 'border-slate-100 text-slate-600 hover:border-blue-200 hover:bg-blue-50/50'}
                                                ${isMissionActive ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                        >
                                            <MapPin size={14} className={hospitalDest?.id === h.id ? 'text-blue-500 mt-0.5' : 'text-slate-400 mt-0.5'} />
                                            <div>
                                                <p className="font-semibold leading-tight">{h.name}</p>
                                                <p className="text-[10px] text-slate-400 mt-0.5">{h.lat.toFixed(4)}, {h.lng.toFixed(4)}</p>
                                            </div>
                                            {hospitalDest?.id === h.id && <CheckCircle size={14} className="text-blue-500 ml-auto mt-0.5 flex-shrink-0" />}
                                        </button>
                                    ))}
                                </div>

                                <div className="border-t border-slate-100 pt-3 space-y-2">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Or pick on map</p>
                                    <div className="flex gap-2">
                                        <input
                                            value={customHospital}
                                            onChange={e => setCustomHospital(e.target.value)}
                                            placeholder="Custom location name..."
                                            disabled={isMissionActive}
                                            className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-400 outline-none"
                                        />
                                        <button
                                            onClick={() => setIsPicking(!isPicking)}
                                            disabled={isMissionActive}
                                            className={`px-3 py-2 rounded-xl text-sm font-bold border transition-all
                                                ${isPicking ? 'bg-amber-500 text-white border-amber-500' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                                        >
                                            <MapPin size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Mission Status */}
                            <div className="bg-white p-5 rounded-[2rem] border shadow-sm space-y-3">
                                <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
                                    <Siren size={18} className="text-red-500" />
                                    MISSION STATUS
                                </div>

                                <div className={`p-4 rounded-2xl border ${isMissionActive ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'}`}>
                                    <div className="flex items-center gap-2 mb-1">
                                        <div className={`w-2 h-2 rounded-full ${isMissionActive ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                                        <span className="text-xs font-black uppercase text-slate-500">
                                            {isMissionActive ? 'ACTIVE' : 'STANDBY'}
                                        </span>
                                    </div>
                                    <p className="font-bold text-sm text-slate-700">
                                        {hospitalDest ? hospitalDest.name : 'No destination selected'}
                                    </p>
                                    {isMissionActive && (
                                        <div className="mt-2 grid grid-cols-2 gap-2">
                                            <div className="text-center p-2 bg-white rounded-xl border border-green-100">
                                                <p className="text-[10px] text-slate-400 font-bold uppercase">Speed</p>
                                                <p className="text-lg font-black text-green-600">{speed}</p>
                                                <p className="text-[9px] text-slate-400">km/h</p>
                                            </div>
                                            <div className="text-center p-2 bg-white rounded-xl border border-green-100">
                                                <p className="text-[10px] text-slate-400 font-bold uppercase">Signals</p>
                                                <p className="text-lg font-black text-green-600">{greenCount}</p>
                                                <p className="text-[9px] text-slate-400">GREEN</p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Green Corridor Info */}
                                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl text-xs">
                                    <p className="font-black text-emerald-700 uppercase tracking-wide mb-1">🟢 Green Corridor System</p>
                                    <p className="text-emerald-600 leading-snug">
                                        Signals within 400m turn GREEN automatically. Signals within 900m turn RED to hold cross-traffic.
                                    </p>
                                </div>
                            </div>

                            {/* Mission Log */}
                            <div className="bg-slate-900 p-4 rounded-[2rem] text-white space-y-2">
                                <div className="flex items-center gap-2 font-black text-slate-300 text-xs uppercase tracking-wide">
                                    <Radio size={12} className="text-green-400 animate-pulse" />
                                    MISSION LOG
                                </div>
                                <div className="space-y-1 max-h-40 overflow-y-auto">
                                    {missionLog.length === 0 ? (
                                        <p className="text-slate-500 text-xs italic">Awaiting mission start...</p>
                                    ) : (
                                        missionLog.map((log, i) => (
                                            <div key={i} className="text-xs text-slate-300 py-1 border-b border-white/5 flex items-start gap-2">
                                                <span className="text-slate-500 font-mono text-[10px] mt-0.5 flex-shrink-0">{String(missionLog.length - i).padStart(2, '0')}</span>
                                                {log}
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </>
                    )}

                    {/* TRAFFIC CONTROL PANEL */}
                    {role === 'traffic' && (
                        <>
                            <div className="bg-white p-5 rounded-[2rem] border shadow-sm space-y-4">
                                <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
                                    <Radio size={18} className="text-blue-500" />
                                    SIGNAL OVERRIDE PANEL
                                </div>
                                <div className="space-y-2">
                                    {signals.map(s => (
                                        <div key={s.id} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                                            <div className={`w-3 h-3 rounded-full flex-shrink-0 ${s.state === 'priority' ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : s.state === 'red' ? 'bg-red-500' : 'bg-amber-400'}`} />
                                            <span className="font-semibold text-sm text-slate-700 flex-1 leading-tight">{s.name}</span>
                                            <button
                                                onClick={() => {
                                                    socket.emit('force_green', s.id);
                                                    // State updates asynchronously via socket sync to prevent override fights
                                                }}
                                                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all flex-shrink-0
                                                    ${s.state === 'priority'
                                                        ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                                                        : 'bg-white border border-slate-200 text-slate-400 hover:border-blue-300 hover:text-blue-500'}`}
                                            >
                                                {s.state === 'priority' ? 'PRIORITY ✓' : 'FORCE GREEN'}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="bg-white p-5 rounded-[2rem] border shadow-sm space-y-3">
                                <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
                                    <AlertTriangle size={18} className="text-orange-500" />
                                    TRAFFIC CONGESTION AREAS
                                </div>
                                {trafficAreas.map(t => (
                                    <div key={t.id} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                                        <div className={`w-3 h-3 rounded-full ${t.level === 'crowded' ? 'bg-red-500' : 'bg-orange-400'}`} />
                                        <div className="flex-1">
                                            <p className="font-semibold text-sm text-slate-700">{t.name}</p>
                                            <p className="text-[10px] text-slate-400 uppercase font-bold">{t.level}</p>
                                        </div>
                                        <AlertCircle size={14} className={t.level === 'crowded' ? 'text-red-400' : 'text-orange-400'} />
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {/* DRIVER PANEL */}
                    {role === 'driver' && (
                        <>
                            <div className="bg-white p-5 rounded-[2rem] border shadow-sm space-y-4">
                                <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
                                    <Bell size={18} className="text-green-500" />
                                    DRIVER ASSISTANT
                                </div>
                                <div className="p-6 bg-slate-900 rounded-[1.5rem] text-center">
                                    <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3 border-2 border-green-500/40">
                                        <div className="w-8 h-8 bg-green-500 rounded-full animate-pulse" />
                                    </div>
                                    <p className="text-2xl font-black text-green-400">LISTENING</p>
                                    <p className="text-xs text-slate-400 mt-1">Emergency beacon monitor active</p>
                                </div>
                                <div className="space-y-2">
                                    <div className="p-3 bg-blue-50 border border-blue-100 rounded-2xl text-xs font-bold text-blue-700">
                                        📍 Your position is being monitored for nearby emergency vehicles.
                                    </div>
                                    <div className="p-3 bg-orange-50 border border-orange-100 rounded-2xl text-xs font-bold text-slate-600">
                                        ⚠️ SAFETY: Do not use headphones while the system is active.
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white p-5 rounded-[2rem] border shadow-sm space-y-3">
                                <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
                                    <Siren size={18} className="text-red-500" />
                                    NEARBY EMERGENCY STATUS
                                </div>
                                {signals.filter(s => s.state !== 'normal').length > 0 ? (
                                    signals.filter(s => s.state !== 'normal').map(s => (
                                        <div key={s.id} className={`flex items-center gap-3 p-3 rounded-2xl border text-sm
                                            ${s.state === 'priority' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                                            <div className={`w-2 h-2 rounded-full ${s.state === 'priority' ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
                                            <span className="font-semibold flex-1">{s.name}</span>
                                            <span className="text-[10px] font-black uppercase">{s.state === 'priority' ? 'AMBULANCE PASSING' : 'HOLD'}</span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-slate-400 text-sm italic text-center py-4">No active emergency corridors nearby.</p>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// ─── Helper Components ────────────────────────────────────────────────────────
const LegendItem = ({ color, label }: { color: string; label: string }) => (
    <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: color }} />
        <span className="text-slate-600 text-[11px]">{label}</span>
    </div>
);

const RoleCard = ({ title, desc, icon, color, badge, badgeColor, features, onClick }: any) => (
    <motion.button
        whileHover={{ y: -6, scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-xl text-left group flex flex-col gap-4 h-full hover:shadow-2xl transition-shadow"
    >
        <div className="flex items-start justify-between w-full">
            <div className={`bg-gradient-to-br ${color} p-4 rounded-2xl text-white shadow-lg`}>
                {React.cloneElement(icon, { size: 28 })}
            </div>
            <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${badgeColor}`}>{badge}</span>
        </div>
        <div>
            <h4 className="text-xl font-black text-slate-800 mb-1.5">{title}</h4>
            <p className="text-sm text-slate-500 leading-snug mb-4">{desc}</p>
            <div className="space-y-1.5">
                {features.map((f: string) => (
                    <div key={f} className="flex items-center gap-2 text-xs text-slate-500">
                        <ChevronRight size={12} className="text-slate-300" />
                        {f}
                    </div>
                ))}
            </div>
        </div>
    </motion.button>
);

export default EmergencyResponse;
