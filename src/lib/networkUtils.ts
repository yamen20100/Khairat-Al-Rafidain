export interface NetworkInterfaceDetail {
  address: string;
  name: string;
  isWifi: boolean;
  isEthernet: boolean;
  isRecommended: boolean;
  score?: number;
}

export interface NetworkInfoResponse {
  success: boolean;
  localIPs: string[];
  interfaceDetails?: NetworkInterfaceDetail[];
  primaryIP?: string;
  port: number;
  hostname: string;
  platform: string;
}

export const getApiBaseUrl = (): string => {
  if (typeof window === "undefined") return "http://127.0.0.1:3000";
  const protocol = window.location.protocol || "";
  const origin = window.location.origin || "";
  if (protocol === "file:" || origin.startsWith("file:") || origin === "null" || !origin) {
    return "http://127.0.0.1:3000";
  }
  return "";
};

export const isVirtualIp = (ip: string | null | undefined): boolean => {
  if (!ip) return true;
  const clean = ip.trim();
  if (clean === "127.0.0.1" || clean === "localhost" || clean === "0.0.0.0") return true;
  if (clean.startsWith("169.254.")) return true; // APIPA
  if (clean.startsWith("192.168.56.")) return true; // VirtualBox
  if (clean.startsWith("100.")) return true; // Tailscale CGNAT
  
  // Check WSL / Hyper-V default virtual switches (e.g. 172.19.192.1, 172.28.0.1)
  const parts = clean.split(".");
  if (parts.length === 4) {
    const p0 = parseInt(parts[0], 10);
    const p1 = parseInt(parts[1], 10);
    const p3 = parseInt(parts[3], 10);
    if (p0 === 172 && p1 >= 16 && p1 <= 31 && (p3 === 1 || p3 === 254 || p3 === 0)) {
      return true;
    }
  }
  return false;
};

export const isValidLocalIp = (ip: string | null | undefined): boolean => {
  if (!ip) return false;
  const clean = ip.trim();
  if (!clean) return false;
  if (isVirtualIp(clean)) return false;
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!ipv4Regex.test(clean)) return false;
  const parts = clean.split(".").map(Number);
  return parts.every(p => p >= 0 && p <= 255);
};

export const getActiveLocalIp = (): string => {
  if (typeof window === "undefined") return "192.168.1.50";
  try {
    const saved = localStorage.getItem("kf_manual_local_ip");
    if (saved && isValidLocalIp(saved) && !isVirtualIp(saved)) {
      return saved.trim();
    }
  } catch (e) {}
  return "192.168.1.50";
};

// WebRTC ICE Candidate local IP detection (client-side fallback with smart filtering)
export const detectLocalIpViaWebRTC = (): Promise<string | null> => {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof RTCPeerConnection === "undefined") {
      return resolve(null);
    }
    try {
      const pc = new RTCPeerConnection({ iceServers: [] });
      pc.createDataChannel("");
      pc.createOffer().then((offer) => pc.setLocalDescription(offer)).catch(() => resolve(null));

      const candidates: string[] = [];

      const finish = () => {
        try { pc.close(); } catch (e) {}
        if (candidates.length === 0) {
          return resolve(null);
        }
        // Score candidates: prefer 192.168.x.x > 10.x.x.x > physical 172.x.x.x
        const validCandidates = candidates.filter(isValidLocalIp);
        if (validCandidates.length === 0) return resolve(null);

        const best = validCandidates.sort((a, b) => {
          const scoreA = a.startsWith("192.168.") ? 100 : a.startsWith("10.") ? 80 : 50;
          const scoreB = b.startsWith("192.168.") ? 100 : b.startsWith("10.") ? 80 : 50;
          return scoreB - scoreA;
        })[0];

        resolve(best || null);
      };

      const timer = setTimeout(finish, 800);

      pc.onicecandidate = (event) => {
        if (!event || !event.candidate || !event.candidate.candidate) {
          finish();
          clearTimeout(timer);
          return;
        }
        const cand = event.candidate.candidate;
        const match = cand.match(/([0-9]{1,3}(\.[0-9]{1,3}){3})/);
        if (match && match[1]) {
          const ip = match[1];
          if (isValidLocalIp(ip) && !candidates.includes(ip)) {
            candidates.push(ip);
          }
        }
      };
    } catch (e) {
      resolve(null);
    }
  });
};

export const detectAndSyncLocalIp = async (): Promise<{ primaryIP: string; localIPs: string[]; interfaceDetails: NetworkInterfaceDetail[] }> => {
  if (typeof window === "undefined") {
    return { primaryIP: "192.168.1.50", localIPs: ["192.168.1.50"], interfaceDetails: [] };
  }

  // Clean up any stale virtual/WSL IP from local storage
  try {
    const existing = localStorage.getItem("kf_manual_local_ip");
    if (existing && isVirtualIp(existing)) {
      localStorage.removeItem("kf_manual_local_ip");
    }
  } catch (e) {}

  // 1. Try Electron IPC bridge if running inside Desktop Electron container
  try {
    const electron = (window as any).electron;
    if (electron && typeof electron.getNetworkInfo === "function") {
      const netInfo: NetworkInfoResponse = await electron.getNetworkInfo();
      if (netInfo && netInfo.success && Array.isArray(netInfo.localIPs) && netInfo.localIPs.length > 0) {
        const validIps = netInfo.localIPs.filter(isValidLocalIp);
        const bestIp = validIps[0] || netInfo.primaryIP || netInfo.localIPs[0];
        if (bestIp && isValidLocalIp(bestIp)) {
          localStorage.setItem("kf_manual_local_ip", bestIp);
          window.dispatchEvent(new Event("storage"));
          window.dispatchEvent(new CustomEvent("kf_ip_updated", { detail: bestIp }));
          return {
            primaryIP: bestIp,
            localIPs: validIps.length > 0 ? validIps : netInfo.localIPs,
            interfaceDetails: netInfo.interfaceDetails || []
          };
        }
      }
    }
  } catch (e) {}

  // 2. Try HTTP Server API endpoint
  try {
    const apiBase = getApiBaseUrl();
    const res = await fetch(`${apiBase}/api/network-info`, { cache: "no-store" }).catch(() => null);
    if (res && res.ok) {
      const data: NetworkInfoResponse = await res.json().catch(() => null);
      if (data && data.success && Array.isArray(data.localIPs) && data.localIPs.length > 0) {
        const validIps = data.localIPs.filter(isValidLocalIp);
        const bestIp = validIps[0] || data.primaryIP || data.localIPs[0];
        
        if (bestIp && isValidLocalIp(bestIp)) {
          localStorage.setItem("kf_manual_local_ip", bestIp);
          window.dispatchEvent(new Event("storage"));
          window.dispatchEvent(new CustomEvent("kf_ip_updated", { detail: bestIp }));
          
          return {
            primaryIP: bestIp,
            localIPs: validIps.length > 0 ? validIps : data.localIPs,
            interfaceDetails: data.interfaceDetails || []
          };
        }
      }
    }
  } catch (err) {
    console.warn("Auto IP detection HTTP warning:", err);
  }

  // 3. Try WebRTC client probe fallback
  try {
    const webrtcIp = await detectLocalIpViaWebRTC();
    if (webrtcIp && isValidLocalIp(webrtcIp)) {
      localStorage.setItem("kf_manual_local_ip", webrtcIp);
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("kf_ip_updated", { detail: webrtcIp }));
      return {
        primaryIP: webrtcIp,
        localIPs: [webrtcIp],
        interfaceDetails: [{
          address: webrtcIp,
          name: "Wi-Fi / LAN (WebRTC)",
          isWifi: true,
          isEthernet: false,
          isRecommended: true
        }]
      };
    }
  } catch (e) {}

  const current = getActiveLocalIp();
  return {
    primaryIP: current,
    localIPs: [current],
    interfaceDetails: []
  };
};

export const getPortalUrl = (role: string, overrideIp?: string, extraParams?: Record<string, string>): string => {
  const queryParts = [`target=${encodeURIComponent(role)}`, `role=${encodeURIComponent(role)}`, `qr=1`];
  if (extraParams) {
    Object.entries(extraParams).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        queryParts.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
      }
    });
  }
  const queryString = queryParts.join("&");

  if (typeof window === "undefined") {
    return `http://192.168.1.50:3000/?${queryString}`;
  }

  const origin = window.location.origin || "";
  const hostname = window.location.hostname || "";
  const isFileProtocol = window.location.protocol === "file:" || origin.startsWith("file:");

  // If running on a cloud / remote deployment (not localhost, 127.0.0.1, or file://)
  if (!isFileProtocol && origin && !hostname.includes("localhost") && !hostname.includes("127.0.0.1") && hostname !== "0.0.0.0") {
    return `${origin}/?${queryString}`;
  }

  // Running on local machine (localhost / 127.0.0.1 / electron / file://)
  const ip = (overrideIp && isValidLocalIp(overrideIp))
    ? overrideIp.trim()
    : getActiveLocalIp();

  const port = (!isFileProtocol && window.location.port && window.location.port !== "0")
    ? window.location.port
    : "3000";
    
  return `http://${ip}:${port}/?${queryString}`;
};

export const saveActiveLocalIp = (ip: string, isUserLocked: boolean = true) => {
  if (typeof window !== "undefined") {
    const cleanIp = ip.trim();
    if (isValidLocalIp(cleanIp)) {
      localStorage.setItem("kf_manual_local_ip", cleanIp);
      if (isUserLocked) {
        localStorage.setItem("kf_manual_ip_user_locked", "true");
      }
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("kf_ip_updated", { detail: cleanIp }));
    }
  }
};

