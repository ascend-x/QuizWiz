const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const os = require('os');
const { ip } = require('ip'); // I installed 'ip' package

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all for local dev, restrict in prod if needed
        methods: ["GET", "POST"]
    }
});

const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Serve React App
app.get(/.*/, (req, res) => {
    // If request asks for a file that exists, static middleware handles it.
    // Otherwise serve index.html for client-side routing.
    const indexPath = path.join(__dirname, 'public', 'index.html');
    res.sendFile(indexPath, (err) => {
        if (err) {
            // If client build not found, just send a basic message
            res.status(404).send("Client build not found. Run 'npm run build' in client directory first.");
        }
    });
});

const gameEvents = require('./socket/gameEvents');

// Security: Generate Admin Token
const ADMIN_TOKEN = Math.floor(1000 + Math.random() * 9000).toString();

// Socket.IO Logic
io.on('connection', (socket) => {
    // console.log('A user connected:', socket.id); // Reduced logs
    gameEvents(io, socket, ADMIN_TOKEN);
});

// Helper to get local IP
function getLocalIp() {
    const interfaces = os.networkInterfaces();
    for (const devName in interfaces) {
        const iface = interfaces[devName];
        for (let i = 0; i < iface.length; i++) {
            const alias = iface[i];
            if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
                return alias.address;
            }
        }
    }
    return '127.0.0.1';
}

server.listen(PORT, '0.0.0.0', () => {
    const localIp = getLocalIp();
    console.log(`\n🚀 Server running!`);
    console.log(`🔒 HOST PASSWORD: ${ADMIN_TOKEN} (Required to create game)`);
    console.log(`🏠 Local: http://localhost:${PORT}`);
    console.log(`📡 Network: http://${localIp}:${PORT}`);
    console.log(`\nScan QR Code (Feature coming soon) to join!\n`);
});
