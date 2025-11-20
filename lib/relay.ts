/**
 * REST Relay Fallback
 * 
 * In a production environment, this would sync CRDT state to a central server
 * when P2P connections fail or for persistence across sessions.
 * 
 * Architecture:
 * - Accepts Y.Doc state updates
 * - Serializes CRDT state
 * - Posts to REST endpoint (e.g., /api/sync)
 * - Stores in persistent database (PostgreSQL, MongoDB, etc.)
 * - Retrieves on reconnection to merge with local state
 */

interface SyncPayload {
  roomId: string;
  timestamp: number;
  stateVector?: Uint8Array;
  update?: Uint8Array;
  userId?: string;
}

/**
 * Syncs local CRDT state to a REST relay server
 * Falls back to this when WebRTC peer discovery fails
 */
export async function syncToRestRelay(data: SyncPayload): Promise<void> {
  console.log("🔄 [RELAY] Syncing to REST relay...", {
    roomId: data.roomId,
    timestamp: new Date(data.timestamp).toISOString(),
    userId: data.userId,
    updateSize: data.update?.length || 0,
  });

  // In production, this would be:
  // await fetch('/api/sync', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({
  //     roomId: data.roomId,
  //     state: Array.from(data.stateVector || []),
  //     update: Array.from(data.update || []),
  //     timestamp: data.timestamp,
  //   }),
  // });

  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  console.log("✅ [RELAY] Sync complete");
}

/**
 * Fetches state from REST relay for initial sync
 */
export async function fetchFromRestRelay(roomId: string): Promise<Uint8Array | null> {
  console.log("📥 [RELAY] Fetching state from REST relay...", { roomId });
  
  // In production:
  // const response = await fetch(`/api/sync/${roomId}`);
  // const data = await response.json();
  // return new Uint8Array(data.state);
  
  await new Promise(resolve => setTimeout(resolve, 300));
  console.log("✅ [RELAY] Fetch complete (no stored state)");
  
  return null;
}

