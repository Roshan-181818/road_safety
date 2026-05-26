const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// --- In-Memory State ---
let ambulancePosition = { lat: 10.850, lng: 76.265 };
let hospitalDestination = null;
let signals = [
    { id: 's1', name: 'Pattambi Highway Signal', lat: 10.7855, lng: 76.2549, state: 'normal' },
    { id: 's2', name: 'Shoranur Intersection', lat: 10.7210, lng: 76.2448, state: 'normal' },
    { id: 's3', name: 'Wadakkancherry Bypass', lat: 10.6566, lng: 76.2346, state: 'normal' },
    { id: 's4', name: 'Mundur Road Signal', lat: 10.5921, lng: 76.2245, state: 'normal' },
    { id: 's5', name: 'Thrissur City Entrance', lat: 10.5598, lng: 76.2195, state: 'normal' },
    { id: 's6', name: 'Downtown Medical Junction', lat: 10.5350, lng: 76.2160, state: 'normal' },
];
let trafficAreas = [
    { id: 't1', lat: 10.7500, lng: 76.2500, level: 'crowded', name: 'Shoranur Bottleneck' },
    { id: 't2', lat: 10.6800, lng: 76.2380, level: 'moderate', name: 'Wadakkancherry Zone' },
    { id: 't3', lat: 10.5800, lng: 76.2220, level: 'crowded', name: 'City Approach Congestion' },
];

// --- Geographic Utils ---
function haversine(p1, p2) {
    const R = 6371; // km
    const dLat = (p2.lat - p1.lat) * Math.PI / 180;
    const dLon = (p2.lng - p1.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// --- Socket Intelligence ---
io.on('connection', (socket) => {
    console.log('User Connected:', socket.id);

    // Initial State Sync
    socket.emit('update_state', { ambulancePosition, signals, trafficAreas, hospitalDestination });

    // Ambulance Driver Updates Position
    socket.on('update_ambulance', (data) => {
        ambulancePosition = data.pos;

        // Automated Green Corridor Logic
        signals = signals.map(s => {
            if (s.isManualOverride && s.state === 'priority') {
                return s; // Keep it overridden
            }
            const dist = haversine(ambulancePosition, { lat: s.lat, lng: s.lng });
            // If ambulance is within 4.5km of signal, turn it green (priority)
            if (dist < 4.5) {
                return { ...s, state: 'priority' };
            } else {
                return { ...s, state: 'normal' };
            }
        });

        io.emit('update_state', { ambulancePosition, signals, trafficAreas, hospitalDestination });

        // Notify nearby drivers
        io.emit('driver_alert', {
            message: "Ambulance approaching! Move LEFT.",
            distance: "Nearby",
            pos: ambulancePosition
        });
    });

    // Ambulance Driver sets Destination
    socket.on('set_hospital', (hospital) => {
        hospitalDestination = hospital;
        console.log(`Route set to: ${hospital.name}`);
        io.emit('update_state', { ambulancePosition, signals, trafficAreas, hospitalDestination });
    });

    // Traffic Authority manual override
    socket.on('force_green', (signalId) => {
        signals = signals.map(s => {
            if (s.id === signalId) {
                // Toggle priority/normal mode
                const newState = s.state === 'priority' ? 'normal' : 'priority';
                return { ...s, state: newState, isManualOverride: newState === 'priority' };
            }
            return s;
        });
        io.emit('update_state', { ambulancePosition, signals, trafficAreas, hospitalDestination });
    });

    socket.on('disconnect', () => {
        console.log('User Disconnected');
    });
});

const PORT = 8001;
server.listen(PORT, () => {
    console.log(`Backend Active: Emergency Intelligent System running on port ${PORT}`);
});
