#!/usr/bin/env node

/**
 * Simple WebSocket Signaling Server for y-webrtc
 * Run this alongside your Next.js dev server
 */

const WebSocket = require('ws');
const http = require('http');

const PORT = 4444;

const server = http.createServer();
const wss = new WebSocket.Server({ server });

const rooms = new Map();

wss.on('connection', (ws) => {
  console.log('📥 New client connected');
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      const { type, room } = data;
      
      if (type === 'subscribe') {
        // Add client to room
        if (!rooms.has(room)) {
          rooms.set(room, new Set());
        }
        rooms.get(room).add(ws);
        ws.room = room;
        
        console.log(`✅ Client joined room: ${room} (${rooms.get(room).size} peers)`);
        
        // Broadcast to all peers in the room
        broadcastToRoom(room, message, ws);
      } else {
        // Forward message to all peers in the room
        if (ws.room) {
          broadcastToRoom(ws.room, message, ws);
        }
      }
    } catch (error) {
      console.error('❌ Error processing message:', error);
    }
  });
  
  ws.on('close', () => {
    if (ws.room && rooms.has(ws.room)) {
      rooms.get(ws.room).delete(ws);
      console.log(`👋 Client left room: ${ws.room} (${rooms.get(ws.room).size} peers remaining)`);
      
      if (rooms.get(ws.room).size === 0) {
        rooms.delete(ws.room);
        console.log(`🗑️ Room ${ws.room} deleted (empty)`);
      }
    }
  });
});

function broadcastToRoom(room, message, sender) {
  if (!rooms.has(room)) return;
  
  rooms.get(room).forEach((client) => {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

server.listen(PORT, () => {
  console.log('🚀 ============================================');
  console.log('🚀 y-webrtc Signaling Server Running');
  console.log('🚀 Port:', PORT);
  console.log('🚀 WebSocket URL: ws://localhost:' + PORT);
  console.log('🚀 ============================================');
  console.log('💡 Use this URL in your MeshProvider signaling config');
  console.log('');
});

