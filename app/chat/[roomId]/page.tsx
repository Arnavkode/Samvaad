"use client";

import { useEffect, useState, useRef, use } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import * as Y from "yjs";
import { MeshProvider, useMesh } from "@/components/MeshProvider";
import { 
  Radio, 
  Send, 
  Users, 
  Wifi, 
  WifiOff, 
  AlertTriangle,
  ArrowLeft,
  Activity,
  Database
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  userId: string;
  text: string;
  timestamp: number;
}

function ChatInterface({ roomId }: { roomId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = searchParams.get("user") || "Anonymous";
  const { 
    doc, 
    provider, 
    connected, 
    peerCount, 
    simulatePacketLoss, 
    setSimulatePacketLoss,
    relaySyncTriggered 
  } = useMesh();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesArrayRef = useRef<Y.Array<any> | null>(null);

  // Initialize Yjs array and observer
  useEffect(() => {
    if (!doc) {
      console.warn("⚠️ [CHAT] Y.Doc not available yet");
      return;
    }

    console.log("✅ [CHAT] Y.Doc available, initializing messages array");
    const yMessages = doc.getArray<Message>("messages");
    messagesArrayRef.current = yMessages;

    // Load initial messages
    const loadMessages = () => {
      const msgs = yMessages.toArray();
      console.log("📥 [CHAT] Loaded initial messages:", msgs.length);
      setMessages(msgs);
    };

    // Observer for real-time updates
    const observer = () => {
      const msgs = yMessages.toArray();
      console.log("🔄 [CHAT] Messages updated:", msgs.length, "messages");
      
      if (simulatePacketLoss) {
        // Simulate packet loss: delay updates by 2 seconds
        console.warn("📡 [PACKET LOSS] Simulating network delay (2s)");
        setTimeout(() => {
          setMessages(msgs);
        }, 2000);
      } else {
        setMessages(msgs);
      }
    };

    loadMessages();
    yMessages.observe(observer);

    return () => {
      yMessages.unobserve(observer);
    };
  }, [doc, simulatePacketLoss]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !messagesArrayRef.current) {
      console.warn("⚠️ [CHAT] Cannot send: missing input or Yjs array");
      return;
    }

    const message: Message = {
      id: `${Date.now()}-${Math.random()}`,
      userId,
      text: inputText.trim(),
      timestamp: Date.now(),
    };

    console.log("📤 [CHAT] Sending message:", message);

    // Push to Yjs array (CRDT will sync automatically)
    messagesArrayRef.current.push([message]);
    setInputText("");
    
    console.log("✅ [CHAT] Message added to Yjs array, total messages:", messagesArrayRef.current.length);
  };

  const handleLeave = () => {
    router.push("/");
  };

  return (
    <div className="h-screen flex flex-col">
      {/* Header - Scaled Up */}
      <header className="bg-slate-900 border-b-2 border-emerald-500/30 p-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button
              onClick={handleLeave}
              className="p-3 hover:bg-slate-800 rounded-xl transition-colors"
              title="Leave room"
            >
              <ArrowLeft className="w-7 h-7 text-slate-400" />
            </button>
            <div className="flex items-center gap-4">
              <Radio className="w-10 h-10 text-emerald-500" />
              <div>
                <h1 className="text-3xl font-bold text-emerald-500">ROOM: {roomId}</h1>
                <p className="text-base text-slate-400">Operator: {userId}</p>
              </div>
            </div>
          </div>

          {/* Status Indicators - Larger & Touch-Friendly */}
          <div className="flex items-center gap-4">
            {/* P2P Status */}
            <div
              className={cn(
                "flex items-center gap-3 px-5 py-3 rounded-xl border-2",
                connected
                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-500"
                  : "bg-red-500/10 border-red-500/40 text-red-500"
              )}
            >
              {connected ? (
                <Wifi className="w-6 h-6" />
              ) : (
                <WifiOff className="w-6 h-6 animate-pulse" />
              )}
              <span className="text-base font-bold uppercase">
                {connected ? "P2P Active" : "Disconnected"}
              </span>
            </div>

            {/* Peer Count */}
            <div className="flex items-center gap-3 px-5 py-3 rounded-xl border-2 border-slate-700 bg-slate-800/50 text-slate-300">
              <Users className="w-6 h-6" />
              <span className="text-base font-bold">{peerCount} PEERS</span>
            </div>

            {/* Packet Loss Toggle - Larger & Touch-Friendly */}
            <button
              onClick={() => setSimulatePacketLoss(!simulatePacketLoss)}
              className={cn(
                "flex items-center gap-3 px-6 py-3 rounded-xl border-2 font-bold text-base uppercase transition-all hover:scale-105 active:scale-95",
                simulatePacketLoss
                  ? "bg-amber-500/20 border-amber-500/60 text-amber-400 shadow-lg shadow-amber-500/20"
                  : "bg-slate-800/50 border-slate-600 text-slate-400 hover:border-amber-500/50"
              )}
            >
              <AlertTriangle className="w-6 h-6" />
              <span>Packet Loss {simulatePacketLoss ? "ON" : "OFF"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Flashing Warning Bar - When Packet Loss is ON */}
      {simulatePacketLoss && (
        <div className="bg-amber-500/90 border-b-2 border-amber-600 animate-pulse">
          <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-950 animate-bounce" />
            <span className="text-lg font-bold text-amber-950 uppercase tracking-wide">
              ⚠ NETWORK DEGRADED: LATENCY INJECTED (+2000ms)
            </span>
            <AlertTriangle className="w-6 h-6 text-amber-950 animate-bounce" />
          </div>
        </div>
      )}

      {/* Toast Notification - Relay Sync */}
      {relaySyncTriggered && (
        <div className="fixed top-24 right-6 z-50 animate-in slide-in-from-right">
          <div className="bg-slate-800 border-2 border-emerald-500/50 rounded-xl px-6 py-4 shadow-2xl shadow-emerald-500/20 flex items-center gap-3">
            <Database className="w-6 h-6 text-emerald-500 animate-pulse" />
            <div>
              <p className="text-base font-bold text-emerald-400">RELAY SYNC COMPLETE</p>
              <p className="text-sm text-slate-400">backup_relay_verified.json</p>
            </div>
          </div>
        </div>
      )}

      {/* Messages Area - Wider Layout */}
      <main className="flex-1 overflow-y-auto p-6 bg-slate-950">
        <div className="max-w-6xl mx-auto space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-20">
              <Activity className="w-20 h-20 text-slate-700 mx-auto mb-6" />
              <p className="text-slate-500 text-xl">
                No transmissions yet. Initialize conversation.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.userId === userId;
              const userColor = getUserColor(msg.userId);

              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex",
                    isOwn ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-2xl px-6 py-4 rounded-xl border-2",
                      isOwn
                        ? "bg-emerald-900/30 border-emerald-500/40"
                        : "bg-slate-800/50 border-slate-600"
                    )}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <span
                        className="text-sm font-bold uppercase tracking-wide"
                        style={{ color: userColor }}
                      >
                        {msg.userId}
                      </span>
                      <span className="text-sm text-slate-500">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-lg text-slate-100 break-words leading-relaxed">
                      {msg.text}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area - Larger Controls */}
      <footer className="bg-slate-900 border-t-2 border-emerald-500/30 p-6">
        <div className="max-w-6xl mx-auto">
          <form onSubmit={handleSendMessage} className="flex gap-4">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Transmit message..."
              className="flex-1 bg-slate-800 border-2 border-slate-600 rounded-xl px-6 py-5 text-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-white px-10 py-5 rounded-xl transition-all duration-200 flex items-center gap-3 font-bold text-lg uppercase shadow-lg hover:shadow-emerald-500/30 hover:scale-105 active:scale-95"
            >
              <Send className="w-6 h-6" />
              Send
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
}

// Wrapper to provide MeshProvider
export default function ChatPage({ params }: { params: Promise<{ roomId: string }> }) {
  const resolvedParams = use(params);
  const searchParams = useSearchParams();
  const userId = searchParams.get("user") || "Anonymous";

  console.log("🔷 [CHAT PAGE] Rendering with params:", {
    roomId: resolvedParams.roomId,
    userId,
    fullUrl: typeof window !== 'undefined' ? window.location.href : 'SSR'
  });

  return (
    <MeshProvider roomId={resolvedParams.roomId} userId={userId}>
      <ChatInterface roomId={resolvedParams.roomId} />
    </MeshProvider>
  );
}

// Generate consistent color from userId
function getUserColor(userId: string): string {
  const colors = [
    "#10b981", // emerald-500
    "#3b82f6", // blue-500
    "#f59e0b", // amber-500
    "#ef4444", // red-500
    "#8b5cf6", // violet-500
    "#ec4899", // pink-500
    "#06b6d4", // cyan-500
  ];

  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length];
}

