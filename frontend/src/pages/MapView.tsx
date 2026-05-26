import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import { AlertTriangle, MapPin, Filter, Layers, Loader2 } from 'lucide-react';
import L from 'leaflet';
import api from '../services/api';

// Fix for default marker icon in React Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface HazardReport {
    id: number;
    latitude: number;
    longitude: number;
    type: string;
    subtype: string;
    status: string;
    ai_hazard_score: number;
}

const MapView: React.FC = () => {
    const [activeFilter, setActiveFilter] = useState('all');
    const [reports, setReports] = useState<HazardReport[]>([]);
    const [loading, setLoading] = useState(true);

    // Bharat Center
    const center: [number, number] = [10.8505, 76.2711];

    useEffect(() => {
        const fetchMarkers = async () => {
            try {
                const response = await api.get('/reports/map');
                setReports(response.data);
            } catch (error) {
                console.error("Error fetching map reports:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchMarkers();
    }, []);

    const filteredReports = activeFilter === 'all'
        ? reports
        : reports.filter(r => r.type.toLowerCase() === activeFilter.slice(0, -1).toLowerCase());

    return (
        <div className="h-[calc(100vh-180px)] md:h-[calc(100vh-140px)] relative rounded-3xl overflow-hidden border border-slate-200 shadow-2xl">
            {loading && (
                <div className="absolute inset-0 z-[2000] bg-white/50 backdrop-blur-sm flex items-center justify-center">
                    <div className="bg-white p-6 rounded-3xl shadow-2xl flex flex-col items-center gap-4">
                        <Loader2 className="animate-spin text-bharat-green w-10 h-10" />
                        <p className="font-bold text-slate-700">Loading Hazard Map...</p>
                    </div>
                </div>
            )}

            {/* Map Controls Floating */}
            <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-2">
                <div className="glass p-2 rounded-2xl shadow-xl flex flex-col gap-1">
                    <button className="p-3 bg-white hover:bg-slate-100 rounded-xl transition-colors shadow-sm" title="Zoom In">
                        <Layers size={18} className="text-slate-600" />
                    </button>
                </div>
            </div>

            <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-4 max-w-xs w-full sm:w-64">
                <div className="glass p-4 rounded-3xl shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-800">Map Filter</h3>
                        <Filter size={16} className="text-slate-400" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {['all', 'hazards', 'violations'].map((f) => (
                            <button
                                key={f}
                                onClick={() => setActiveFilter(f)}
                                className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition-all ${activeFilter === f ? 'bg-bharat-green text-white shadow-md shadow-green-900/10' : 'bg-white text-slate-500 border border-slate-100'
                                    }`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="glass p-4 rounded-3xl shadow-xl">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                            <AlertTriangle size={20} />
                        </div>
                        <div>
                            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Live Alerts</p>
                            <p className="text-sm font-bold text-slate-800">{reports.length} Reports Found</p>
                        </div>
                    </div>
                </div>
            </div>

            <MapContainer center={center} zoom={8} scrollWheelZoom={true} className="h-full w-full">
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {filteredReports.map((hazard) => {
                    const pos: [number, number] = [hazard.latitude, hazard.longitude];
                    const isHighRisk = hazard.ai_hazard_score > 0.8;
                    const isMediumRisk = hazard.ai_hazard_score > 0.5;

                    return (
                        <React.Fragment key={hazard.id}>
                            <Marker position={pos}>
                                <Popup className="custom-popup">
                                    <div className="p-1">
                                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${isHighRisk ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'
                                            }`}>
                                            {hazard.status}
                                        </span>
                                        <h4 className="font-bold text-slate-800 mt-2">{hazard.subtype}</h4>
                                        <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                                            <MapPin size={10} />
                                            Lat: {hazard.latitude.toFixed(2)}, Lng: {hazard.longitude.toFixed(2)}
                                        </div>
                                        <p className="text-xs font-medium text-slate-600 mt-3">AI Hazard Score: {(hazard.ai_hazard_score * 100).toFixed(0)}%</p>
                                        <button className="w-full mt-3 py-2 bg-bharat-green text-white text-xs font-bold rounded-lg transition-transform hover:scale-[1.02]">View Full Evidence</button>
                                    </div>
                                </Popup>
                            </Marker>

                            {isHighRisk && (
                                <Circle
                                    center={pos}
                                    radius={2000}
                                    pathOptions={{ color: '#d32f2f', fillColor: '#d32f2f', fillOpacity: 0.2, weight: 1 }}
                                />
                            )}
                            {isMediumRisk && !isHighRisk && (
                                <Circle
                                    center={pos}
                                    radius={1500}
                                    pathOptions={{ color: '#fbc02d', fillColor: '#fbc02d', fillOpacity: 0.1, weight: 1 }}
                                />
                            )}
                        </React.Fragment>
                    );
                })}
            </MapContainer>
        </div>
    );
};

export default MapView;
