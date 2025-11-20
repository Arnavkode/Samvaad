"use client";

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";
import * as Y from "yjs";
import { WebrtcProvider } from "y-webrtc";
import { syncToRestRelay } from "@/lib/relay";

interface MeshContextValue {
  doc: Y.Doc | null;
  provider: WebrtcProvider | null;
  connected: boolean;
  peerCount: number;
  simulatePacketLoss: boolean;
  setSimulatePacketLoss: (value: boolean) => void;
  relaySyncTriggered: boolean;
}

const MeshContext = createContext<MeshContextValue>({
  doc: null,
  provider: null,
  connected: false,
  peerCount: 0,
  simulatePacketLoss: false,
  setSimulatePacketLoss: () => {},
  relaySyncTriggered: false,
});

export const useMesh = () => useContext(MeshContext);

interface MeshProviderProps {
  roomId: string;
  userId: string;
  children: React.ReactNode;
}

export function MeshProvider({ roomId, userId, children }: MeshProviderProps) {
  const [doc, setDoc] = useState<Y.Doc | null>(null);
  const [provider, setProvider] = useState<WebrtcProvider | null>(null);
  const [connected, setConnected] = useState(false);
  const [peerCount, setPeerCount] = useState(0);
  const [simulatePacketLoss, setSimulatePacketLoss] = useState(false);
  const [relaySyncTriggered, setRelaySyncTriggered] = useState(false);
  
  // Refs to track initialization state and prevent double-mounting
  const isInitializedRef = useRef(false);
  const yDocRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<WebrtcProvider | null>(null);
  const syncTimerRef = useRef<NodeJS.Timeout | null>(null);
  const awarenessRetryCount = useRef(0);
  const cleanupTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Safe awareness setter with retry logic
  const setAwarenessWithRetry = useCallback((provider: WebrtcProvider, maxRetries = 3) => {
    if (!provider || !provider.awareness) {
      if (awarenessRetryCount.current < maxRetries) {
        awarenessRetryCount.current++;
        console.warn(`⚠️ [MESH] Awareness not ready, retry ${awarenessRetryCount.current}/${maxRetries}`);
        setTimeout(() => setAwarenessWithRetry(provider, maxRetries), 500);
        return;
      }
      console.error("❌ [MESH] Awareness not available after retries");
      return;
    }

    try {
      provider.awareness.setLocalStateField("user", {
        name: userId,
        color: getRandomColor(userId),
      });
      console.log("✅ [MESH] Awareness metadata set successfully");
      awarenessRetryCount.current = 0;
    } catch (error) {
      console.error("❌ [MESH] Failed to set awareness:", error);
    }
  }, [userId]);

  // Trigger relay sync notification
  const triggerRelaySyncNotification = useCallback(() => {
    setRelaySyncTriggered(true);
    setTimeout(() => setRelaySyncTriggered(false), 3000);
  }, []);

  useEffect(() => {
    // SSR Safety: Only run on client
    if (typeof window === "undefined") {
      return;
    }

    // Strict Mode Safety: Prevent double initialization
    if (isInitializedRef.current) {
      console.log("⚠️ [MESH] Already initialized, skipping double-mount");
      return;
    }

    // Sanitize room ID: lowercase + trim for exact matches
    const sanitizedRoomId = roomId.toLowerCase().trim();
    
    isInitializedRef.current = true;
    console.log("🚀 [MESH] ============================================");
    console.log("🚀 [MESH] Initializing Y.Doc and WebRTC Provider");
    console.log("🚀 [MESH] Original Room ID:", roomId);
    console.log("🚀 [MESH] Sanitized Room ID:", sanitizedRoomId);
    console.log("🚀 [MESH] User ID:", userId);
    console.log("🚀 [MESH] ============================================");

    // Initialize Yjs document (CRDT foundation)
    const yDoc = new Y.Doc();
    yDocRef.current = yDoc;
    setDoc(yDoc);

    // Initialize WebRTC provider (P2P mesh network)
    // CRITICAL: Only instantiate inside useEffect to avoid SSR errors
    let webrtcProvider: WebrtcProvider | null = null;
    
    try {
      // Use local signaling server first (for ngrok/cross-device testing)
      const signalingServers = [
        "ws://localhost:4444", // LOCAL signaling server (run: npm run signal)
        "wss://signaling.yjs.dev",
        "wss://y-webrtc-signaling-eu.herokuapp.com",
        "wss://y-webrtc-signaling-us.herokuapp.com",
      ];
      
      console.log("🔌 [MESH] Attempting to connect to signaling servers:", signalingServers);
      console.log("💡 [MESH] Make sure local signaling server is running: npm run signal");
      
      webrtcProvider = new WebrtcProvider(sanitizedRoomId, yDoc, {
        signaling: signalingServers,
        password: null,
        maxConns: 50, // Increased for better connectivity
        filterBcConns: false, // CRITICAL: false = allows local network discovery without signaling
        // WebRTC configuration for better NAT traversal
        peerOpts: {
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:global.stun.twilio.com:3478' }
            ]
          }
        },
      } as any); // Type safety: y-webrtc types may be incomplete

      providerRef.current = webrtcProvider;
      setProvider(webrtcProvider);
      
      // Log provider internal state for debugging
      console.log("🔍 [MESH] Provider room property:", (webrtcProvider as any).roomName || (webrtcProvider as any).room);
      console.log("🔍 [MESH] Provider connected:", (webrtcProvider as any).connected);
      console.log("🔍 [MESH] Provider doc:", (webrtcProvider as any).doc ? "✅" : "❌");

      console.log("✅ [MESH] WebRTC Provider initialized");
      console.log("✅ [MESH] Room:", sanitizedRoomId);
      console.log("✅ [MESH] filterBcConns:", false, "(enables local broadcast)");
      console.log("✅ [MESH] maxConns:", 50);
      
      // Test BroadcastChannel availability and functionality
      if (typeof BroadcastChannel !== 'undefined') {
        console.log("✅ [MESH] BroadcastChannel API is AVAILABLE (same-browser tabs will connect)");
        
        // Test direct BroadcastChannel to verify it works
        try {
          const testChannel = new BroadcastChannel(`y-webrtc-${sanitizedRoomId}`);
          console.log("✅ [MESH] Test BroadcastChannel created for room:", `y-webrtc-${sanitizedRoomId}`);
          testChannel.postMessage({ type: 'test', from: userId });
          testChannel.close();
        } catch (e) {
          console.error("❌ [MESH] BroadcastChannel test failed:", e);
        }
      } else {
        console.warn("⚠️ [MESH] BroadcastChannel API NOT available");
      }
      
      console.log("✅ [MESH] STUN servers configured for NAT traversal");
      console.log("🔍 [MESH] Waiting for peer connections...");
      console.log("💡 [MESH] IGNORE WebSocket errors - local broadcast works without them!");
      console.log("💡 [MESH] Open another tab with the SAME room name and watch for peer alerts");

      // Force connection status to true after initialization
      // The "synced" event may not fire immediately, especially for first peer
      setTimeout(() => {
        console.log("⚡ [MESH] Setting initial connection status");
        setConnected(true);
      }, 1000);

      // Safe awareness initialization with retry
      setTimeout(() => {
        if (webrtcProvider) {
          setAwarenessWithRetry(webrtcProvider);
        }
      }, 200);

    } catch (error) {
      console.error("❌ [MESH] Failed to initialize WebRTC provider:", error);
      isInitializedRef.current = false;
      return;
    }

    // Connection status handlers
    const handleSync = (synced: boolean) => {
      console.log("🔗 [MESH] Sync status changed:", synced ? "SYNCED ✅" : "NOT SYNCED ⏳");
      setConnected(synced);
    };

    const handlePeers = (event: any) => {
      const { added, removed, webrtcPeers } = event;
      const count = webrtcPeers ? webrtcPeers.length : 0;
      
      console.log("===========================================");
      console.log("🔔 [MESH] PEER EVENT FIRED!");
      console.log("Added peers:", added);
      console.log("Removed peers:", removed);
      console.log("Total webrtcPeers:", count);
      console.log("===========================================");
      
      // Debug Logging: Peer events
      if (added && added.length > 0) {
        console.log("✅✅✅ [MESH] PEER JOINED! Total peers:", count, " ✅✅✅");
        alert(`🎉 PEER CONNECTED! Now ${count} peer(s) online`);
      }
      if (removed && removed.length > 0) {
        console.log("👋 [MESH] Peer left:", removed, "| Total peers:", count);
      }
      if (added.length === 0 && removed.length === 0) {
        console.log("👥 [MESH] Peer count update:", count);
      }
      
      setPeerCount(count);

      // REST Relay Fallback: Activate when no peers available
      if (count === 0 && yDocRef.current) {
        console.warn("⚠️ [MESH] No peers connected, activating REST relay fallback");
        scheduleRelaySync(yDocRef.current, sanitizedRoomId, userId, triggerRelaySyncNotification);
      }
    };

    if (webrtcProvider) {
      console.log("🎧 [MESH] Attaching event listeners to provider");
      webrtcProvider.on("synced", handleSync);
      webrtcProvider.on("peers", handlePeers);
      
      // Manually log current peer state and test BroadcastChannel
      setTimeout(() => {
        const currentPeers = (webrtcProvider as any).peers || [];
        const webrtcPeers = (webrtcProvider as any).webrtcConns || new Map();
        const bcPeers = (webrtcProvider as any).bcConns || new Set();
        
        console.log("🔍 [MESH] ===== PEER STATUS AFTER 2s =====");
        console.log("🔍 [MESH] Current peers array:", currentPeers);
        console.log("🔍 [MESH] WebRTC connections:", webrtcPeers.size);
        console.log("🔍 [MESH] BroadcastChannel peers:", bcPeers.size);
        console.log("🔍 [MESH] Room name in provider:", (webrtcProvider as any).roomName);
        console.log("🔍 [MESH] Provider awareness clients:", (webrtcProvider as any).awareness?.getStates().size || 0);
        console.log("🔍 [MESH] ===================================");
        
        // Check if BroadcastChannel is actually being used
        const bc = (webrtcProvider as any).broadcastchannel || (webrtcProvider as any).bc;
        if (bc) {
          console.log("✅ [MESH] BroadcastChannel object exists:", bc);
          console.log("✅ [MESH] BroadcastChannel name:", bc.name);
        } else {
          console.error("❌ [MESH] BroadcastChannel object NOT FOUND in provider!");
          console.log("🔍 [MESH] Provider keys:", Object.keys(webrtcProvider as any));
        }
      }, 2000);
      
      // Debug Logging: Signaling connection events
      if ((webrtcProvider as any).signalingConns) {
        (webrtcProvider as any).signalingConns.forEach((conn: any, i: number) => {
          conn.on("connect", () => {
            console.log(`✅ [MESH] Signaling connected: Server ${i + 1}`);
          });
          conn.on("disconnect", () => {
            console.warn(`⚠️ [MESH] Signaling disconnected: Server ${i + 1}`);
          });
          conn.on("error", (error: any) => {
            console.error(`❌ [MESH] Signaling error on Server ${i + 1}:`, error);
          });
        });
      }
      
      // Log broadcast channel usage (for same-network peers)
      console.log("📡 [MESH] BroadcastChannel enabled for local peer discovery");
      console.log("📡 [MESH] If both devices are on the same network, they should connect even without signaling servers");
      
      // Custom BroadcastChannel removed - use proper WebRTC signaling instead
      console.log("💡 [MESH] Peer discovery via WebRTC signaling (not custom BC)");
      
      // FALLBACK: Create our own BroadcastChannel for manual peer discovery
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const customChannel = new BroadcastChannel(`samvaad-discovery-${sanitizedRoomId}`);
          customBroadcastRef.current = customChannel;
          
          customChannel.onmessage = (event) => {
            console.log("📢 [CUSTOM BC] Received message:", event.data);
            if (event.data.type === 'peer-announce' && event.data.userId !== userId) {
              console.log("🎉 [CUSTOM BC] PEER DISCOVERED via custom BroadcastChannel:", event.data.userId);
              // Manually trigger peer count update
              setPeerCount((prev) => prev + 1);
            }
          };
          
          // Announce our presence
          customChannel.postMessage({
            type: 'peer-announce',
            userId,
            roomId: sanitizedRoomId,
            timestamp: Date.now()
          });
          
          console.log("✅ [CUSTOM BC] Custom peer discovery channel active");
          
          // Keep announcing every 5 seconds
          const announceInterval = setInterval(() => {
            customChannel.postMessage({
              type: 'peer-announce',
              userId,
              roomId: sanitizedRoomId,
              timestamp: Date.now()
            });
          }, 5000);
          
          // Store interval for cleanup
          (customChannel as any).announceInterval = announceInterval;
        } catch (e) {
          console.error("❌ [CUSTOM BC] Failed to create custom BroadcastChannel:", e);
        }
      }
    }

    // Periodic REST relay backup sync (every 30s)
    const startPeriodicSync = () => {
      syncTimerRef.current = setInterval(() => {
        if (yDocRef.current) {
          const state = Y.encodeStateAsUpdate(yDocRef.current);
          syncToRestRelay({
            roomId: sanitizedRoomId,
            timestamp: Date.now(),
            update: state,
            userId,
          }).then(() => {
            triggerRelaySyncNotification();
          });
        }
      }, 30000);
    };

    startPeriodicSync();

    // Robust cleanup function
    return () => {
      console.log("🛑 [MESH] Cleaning up providers");
      
      // Clear periodic sync timer
      if (syncTimerRef.current) {
        clearInterval(syncTimerRef.current);
        syncTimerRef.current = null;
      }

      // Destroy WebRTC provider
      if (providerRef.current) {
        try {
          // Remove event listeners before destroying
          providerRef.current.off("synced", handleSync);
          providerRef.current.off("peers", handlePeers);
          
          providerRef.current.destroy();
          console.log("✅ [MESH] WebRTC provider destroyed");
        } catch (error) {
          console.error("❌ [MESH] Error destroying provider:", error);
        }
        providerRef.current = null;
        setProvider(null);
      }

      // Destroy Yjs document
      if (yDocRef.current) {
        try {
          yDocRef.current.destroy();
          console.log("✅ [MESH] Y.Doc destroyed");
        } catch (error) {
          console.error("❌ [MESH] Error destroying Y.Doc:", error);
        }
        yDocRef.current = null;
        setDoc(null);
      }

      // Reset initialization flag for proper cleanup
      isInitializedRef.current = false;
    };
  }, [roomId, userId, setAwarenessWithRetry, triggerRelaySyncNotification]);

  return (
    <MeshContext.Provider
      value={{
        doc,
        provider,
        connected,
        peerCount,
        simulatePacketLoss,
        setSimulatePacketLoss,
        relaySyncTriggered,
      }}
    >
      {children}
    </MeshContext.Provider>
  );
}

// Schedule a one-time REST relay sync with notification
function scheduleRelaySync(
  doc: Y.Doc, 
  roomId: string, 
  userId: string,
  onSyncComplete?: () => void
) {
  setTimeout(() => {
    try {
      const state = Y.encodeStateAsUpdate(doc);
      syncToRestRelay({
        roomId,
        timestamp: Date.now(),
        update: state,
        userId,
      }).then(() => {
        if (onSyncComplete) onSyncComplete();
      });
    } catch (error) {
      console.error("❌ [RELAY] Error during scheduled sync:", error);
    }
  }, 2000);
}

// Generate consistent color from userId
function getRandomColor(seed: string): string {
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
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
}

