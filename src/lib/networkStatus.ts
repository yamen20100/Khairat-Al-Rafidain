/**
 * Network Status Monitor for Khairat Al-Rafidain System
 * Detects real-time connection status (Online, Offline, Slow) with active server health pinging.
 */

export type ConnectionState = "online" | "offline" | "slow";

export interface NetworkStatusInfo {
  state: ConnectionState;
  isOnline: boolean;
  isSlow: boolean;
  lastCheckedAt: number;
  rttMs?: number;
}

class NetworkStatusDetector {
  private currentState: ConnectionState = typeof navigator !== "undefined" && navigator.onLine ? "online" : "offline";
  private listeners: Set<(status: NetworkStatusInfo) => void> = new Set();
  private pingIntervalId?: any;
  private lastRtt = 0;

  constructor() {
    if (typeof window !== "undefined") {
      window.addEventListener("online", () => this.checkServerConnection());
      window.addEventListener("offline", () => this.updateState("offline"));

      // Initial ping & periodic check every 12 seconds
      this.checkServerConnection();
      this.pingIntervalId = setInterval(() => this.checkServerConnection(), 12000);
    }
  }

  public subscribe(listener: (status: NetworkStatusInfo) => void): () => void {
    this.listeners.add(listener);
    // Send immediate initial status
    listener(this.getStatus());
    return () => this.listeners.delete(listener);
  }

  public getStatus(): NetworkStatusInfo {
    return {
      state: this.currentState,
      isOnline: this.currentState !== "offline",
      isSlow: this.currentState === "slow",
      lastCheckedAt: Date.now(),
      rttMs: this.lastRtt
    };
  }

  public async checkServerConnection(): Promise<NetworkStatusInfo> {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.updateState("offline");
      return this.getStatus();
    }

    const start = Date.now();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch("/api/health", {
        method: "GET",
        cache: "no-store",
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      const rtt = Date.now() - start;
      this.lastRtt = rtt;

      if (res.ok) {
        if (rtt > 2500) {
          this.updateState("slow");
        } else {
          this.updateState("online");
        }
      } else {
        this.updateState("offline");
      }
    } catch (err) {
      this.updateState("offline");
    }

    return this.getStatus();
  }

  private updateState(newState: ConnectionState) {
    const stateChanged = this.currentState !== newState;
    this.currentState = newState;

    const status = this.getStatus();
    if (stateChanged && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("kf_network_change", { detail: status }));
    }

    this.listeners.forEach((fn) => fn(status));
  }
}

export const networkDetector = new NetworkStatusDetector();
