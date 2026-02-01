import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        // Auto-detect host: if in dev, use localhost:3000, else use window.location.origin
        // Since we serve React from Express in prod, window.location.origin is correct.
        // In dev (Vite), we might target localhost:3000 explicitly.
        const url = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
            ? `http://${window.location.hostname}:3000` // Dev mode: Vite on port 5173, Server on 3000
            : window.location.origin; // Prod mode: React served by Express

        const newSocket = io(url);
        setSocket(newSocket);

        return () => newSocket.close();
    }, []);

    return (
        <SocketContext.Provider value={socket}>
            {children}
        </SocketContext.Provider>
    );
};
