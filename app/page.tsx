"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Radio, Shield, Zap } from "lucide-react";

export default function MissionLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log("🚀 [LOGIN] Form submitted", { username, roomId });
    
    if (!username.trim() || !roomId.trim()) {
      console.warn("⚠️ [LOGIN] Missing username or room ID");
      alert("Please enter both username and room ID");
      return;
    }
    
    // Store username in sessionStorage for persistence
    sessionStorage.setItem("samvaad-user", username.trim());
    
    // Navigate to chat room
    const targetUrl = `/chat/${roomId.trim()}?user=${encodeURIComponent(username.trim())}`;
    console.log("🔄 [LOGIN] Navigating to:", targetUrl);
    
    try {
      router.push(targetUrl);
      
      // Fallback: If router.push doesn't work after 500ms, use window.location
      setTimeout(() => {
        console.log("⚠️ [LOGIN] Router didn't navigate, using window.location fallback");
        window.location.href = targetUrl;
      }, 500);
    } catch (error) {
      console.error("❌ [LOGIN] Navigation error:", error);
      // Direct fallback
      window.location.href = targetUrl;
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-5xl">
        {/* Header - Scaled Up */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <Radio className="w-24 h-24 text-emerald-500 animate-pulse" />
              <div className="absolute -top-2 -right-2">
                <Shield className="w-10 h-10 text-emerald-400" />
              </div>
            </div>
          </div>
          <h1 className="text-7xl font-bold text-emerald-500 mb-4 tracking-tight">
            SAMVAAD
          </h1>
          <p className="text-slate-300 text-2xl mb-4">
            DISASTER-RESILIENT P2P PROTOCOL
          </p>
          <div className="flex items-center justify-center gap-3 mt-4 text-lg text-emerald-500/80">
            <Zap className="w-6 h-6" />
            <span className="font-bold">99.5% DELIVERY | 40%+ PACKET LOSS TOLERANCE</span>
          </div>
        </div>

        {/* Login Form - Wider & Larger */}
        <form onSubmit={handleJoin} className="space-y-6 max-w-3xl mx-auto">
          <div className="border-2 border-emerald-500/40 bg-slate-900/60 rounded-2xl p-10 backdrop-blur shadow-2xl shadow-emerald-500/10">
            <div className="mb-6">
              <label className="block text-emerald-400 text-xl font-bold mb-3 uppercase tracking-wider">
                Callsign
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter operator name"
                className="w-full bg-slate-800 border-2 border-slate-600 rounded-xl px-6 py-5 text-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-emerald-400 text-xl font-bold mb-3 uppercase tracking-wider">
                Mission ID
              </label>
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="Enter room code"
                className="w-full bg-slate-800 border-2 border-slate-600 rounded-xl px-6 py-5 text-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold py-6 rounded-xl transition-all duration-200 uppercase tracking-wider text-xl shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:scale-[1.02] active:scale-[0.98]"
          >
            ▶ INITIALIZE CONNECTION
          </button>
        </form>

        {/* Info Footer - Larger */}
        <div className="mt-12 p-8 border-2 border-slate-700/50 rounded-2xl bg-slate-900/40 max-w-3xl mx-auto">
          <h3 className="text-emerald-400 text-lg font-bold mb-4 uppercase tracking-wider">Protocol Features</h3>
          <ul className="text-slate-300 text-base space-y-2">
            <li className="flex items-center gap-3">
              <span className="text-emerald-500">▸</span>
              <span>CRDT Conflict-Free Replication</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-emerald-500">▸</span>
              <span>WebRTC Mesh P2P Topology</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-emerald-500">▸</span>
              <span>REST Relay Fallback</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-emerald-500">▸</span>
              <span>Public Signaling Servers</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

