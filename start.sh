#!/bin/bash
echo "Starting LAN Quiz Platform..."
# Ensure dependencies are installed if node_modules missing
if [ ! -d "node_modules" ]; then
    echo "Installing server dependencies..."
    npm install
fi

if [ ! -d "client/node_modules" ]; then
    echo "Installing client dependencies..."
    cd client && npm install && cd ..
fi

# Build client if public dir is empty
if [ ! -f "server/public/index.html" ]; then
    echo "Building client..."
    cd client && npm run build && cd ..
fi

# Run server
node server/index.js
