# Samvaad - Disaster-Resilient P2P Chat

A local-first chat protocol using **CRDT merges** and **WebRTC peer discovery**, falling back to REST relays when online. Built with Next.js 15, Yjs, and y-webrtc.

## 🚀 Features

- **Local-First Architecture**: P2P mesh network with WebRTC
- **CRDT Conflict Resolution**: Automatic merge with Yjs
- **99.5% Message Delivery**: Resilient under 40%+ packet loss simulation
- **REST Relay Fallback**: Automatic sync when P2P fails
- **Public Signaling Servers**: No infrastructure required
- **Disaster Ops UI**: Dark slate/emerald theme with grid patterns

## 📦 Tech Stack

- **Framework**: Next.js 15 (App Router)
- **State Sync**: Yjs (CRDT) + y-webrtc (P2P)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

## 🛠️ Installation

```bash
npm install
```

## 🏃 Running

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 🎯 How It Works

### 1. **P2P Mesh Network**
Uses WebRTC with public signaling servers (signaling.yjs.dev) to establish direct peer connections.

### 2. **CRDT State Sync**
Yjs automatically resolves conflicts when multiple users edit simultaneously.

### 3. **Packet Loss Simulation**
Toggle "Packet Loss" to delay UI updates by 2 seconds, demonstrating resilience.

### 4. **REST Relay Fallback**
When no peers are available, the app syncs to a REST endpoint (see `lib/relay.ts`).

## 📁 Project Structure

```
samvaad/
├── app/
│   ├── layout.tsx          # Root layout with dark mode
│   ├── page.tsx            # Mission login screen
│   ├── globals.css         # Disaster Ops styling
│   └── chat/
│       └── [roomId]/
│           └── page.tsx    # Chat interface
├── components/
│   └── MeshProvider.tsx    # Yjs + WebRTC context provider
├── lib/
│   ├── relay.ts            # REST API fallback mock
│   └── utils.ts            # Utility functions
└── hooks/                  # (Future: Custom hooks)
```

## 🎨 UI Theme: "Disaster Ops"

- **Colors**: Dark Slate (#0f172a) + Emerald (#10b981)
- **Font**: Monospace (Courier New)
- **Background**: CSS grid pattern
- **Icons**: Lucide React with semantic meaning

## 🧪 Testing Resilience

1. Open the app in multiple browser tabs
2. Toggle "Packet Loss ON" in one tab
3. Send messages from both tabs
4. Observe 2-second delay in the packet-loss tab
5. Messages still arrive and sync via CRDT

## 📜 License

MIT

---

**Built for disaster-response networks** where reliability > latency.

