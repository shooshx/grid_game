const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Serve static files
app.use(express.static('public'));

// Store the grid state (50x50 = 2500 cells)
let gridState = new Array(2500).fill('#ffffff');

// Track connected clients
let clients = new Set();

wss.on('connection', (ws) => {
    clients.add(ws);
    console.log('New client connected. Total clients:', clients.size);
    
    // Send current grid state to new client
    ws.send(JSON.stringify({
        type: 'init',
        gridState: gridState
    }));
    
    // Handle messages from clients
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            
            if (data.type === 'paint') {
                // Update server grid state
                data.cells.forEach(cellData => {
                    if (cellData.index >= 0 && cellData.index < 2500) {
                        gridState[cellData.index] = cellData.color;
                    }
                });
                
                // Broadcast to all other clients
                clients.forEach(client => {
                    if (client !== ws && client.readyState === WebSocket.OPEN) {
                        client.send(JSON.stringify({
                            type: 'paint',
                            cells: data.cells
                        }));
                    }
                });
            }
        } catch (error) {
            console.error('Error processing message:', error);
        }
    });
    
    // Handle client disconnect
    ws.on('close', () => {
        clients.delete(ws);
        console.log('Client disconnected. Total clients:', clients.size);
    });
    
    ws.on('error', (error) => {
        console.error('WebSocket error:', error);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log('Waiting for connections...');
});
