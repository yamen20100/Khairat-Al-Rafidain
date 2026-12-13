// Web Audio API Synthesizers for Farm System Notifications and Alarms

let sharedAudioCtx: AudioContext | null = null;

export const getUnlockedAudioContext = (): AudioContext | null => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioContextClass();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch (e) {
    return null;
  }
};

export const setupGlobalAudioUnlock = () => {
  if (typeof window === "undefined") return;
  const unlock = () => {
    const ctx = getUnlockedAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
  window.addEventListener("touchstart", unlock, { passive: true });
  window.addEventListener("click", unlock, { passive: true });
  window.addEventListener("focus", unlock, { passive: true });
  window.addEventListener("mouseenter", unlock, { passive: true });
  window.addEventListener("DOMContentLoaded", unlock, { passive: true });
};

// Storage Key Constants
export const AUDIO_STORAGE_KEYS = {
  ALARM_VOLUME: "kf_alarm_volume",       // 0 to 100
  ALARM_TONE: "kf_alarm_tone",           // industrial | piercing | pulsing | dual_horn
  NOTIF_VOLUME: "kf_notification_volume",// 0 to 100
  NOTIF_TONE: "kf_notification_tone",    // chime | bell | ping | double_beep
};

// Helper to get audio volume scale (0.0 to 1.0)
export const getAudioVolumeScale = (key: string, defaultPercent: number = 80): number => {
  try {
    if (typeof localStorage === "undefined") return defaultPercent / 100;
    const stored = localStorage.getItem(key);
    if (stored === null) return defaultPercent / 100;
    const num = Number(stored);
    if (isNaN(num)) return defaultPercent / 100;
    return Math.max(0, Math.min(100, num)) / 100;
  } catch {
    return defaultPercent / 100;
  }
};

// Helper to get stored audio tone setting
export const getAudioToneSetting = (key: string, defaultTone: string): string => {
  try {
    if (typeof localStorage === "undefined") return defaultTone;
    return localStorage.getItem(key) || defaultTone;
  } catch {
    return defaultTone;
  }
};

// Helper to check if the master sound is globally muted
export const isMasterAudioMuted = (): boolean => {
  try {
    if (typeof localStorage === "undefined") return false;
    return localStorage.getItem("kf_sync_audio_enabled") === "false";
  } catch {
    return false;
  }
};

// Helper to check if emergency siren alerts are enabled
export const isSirenAudioEnabled = (): boolean => {
  try {
    if (isMasterAudioMuted()) return false;
    if (typeof localStorage === "undefined") return true;
    if (localStorage.getItem("kf_siren_enabled") === "false") return false;
    const vol = getAudioVolumeScale(AUDIO_STORAGE_KEYS.ALARM_VOLUME, 90);
    return vol > 0;
  } catch {
    return true;
  }
};

// Helper to check if notification chime alerts are enabled
export const isNotificationAudioEnabled = (): boolean => {
  try {
    if (isMasterAudioMuted()) return false;
    const vol = getAudioVolumeScale(AUDIO_STORAGE_KEYS.NOTIF_VOLUME, 80);
    return vol > 0;
  } catch {
    return true;
  }
};

/**
 * Play Notification Chime Sound (مع المراعاة الفردية لمستوى الصوت ونوع النغمة)
 */
export const playSyncNotificationSound = (overrideVolume?: number, overrideTone?: string) => {
  try {
    // If called automatically (no override), respect global mute and notification setting
    if (overrideVolume === undefined) {
      if (isMasterAudioMuted() || !isNotificationAudioEnabled()) return;
    } else if (overrideVolume <= 0) {
      return;
    }

    const volumeScale = overrideVolume !== undefined 
      ? Math.max(0, Math.min(100, overrideVolume)) / 100 
      : getAudioVolumeScale(AUDIO_STORAGE_KEYS.NOTIF_VOLUME, 80);

    if (volumeScale <= 0) return; // Muted

    const audioCtx = getUnlockedAudioContext();
    if (!audioCtx) return;

    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const tone = overrideTone || getAudioToneSetting(AUDIO_STORAGE_KEYS.NOTIF_TONE, "chime");
    const now = audioCtx.currentTime;

    if (tone === "bell") {
      // Crisp Resonant Bell Ping
      const freqs = [1318.51, 2637.02];
      freqs.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now);
        
        const masterGain = (idx === 0 ? 0.90 : 0.40) * volumeScale;
        gain.gain.setValueAtTime(masterGain, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
      });
    } else if (tone === "ping") {
      // Soft Double Ping
      const notes = [
        { freq: 880, start: 0, dur: 0.15 },
        { freq: 1320, start: 0.1, dur: 0.25 },
      ];
      notes.forEach((n) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, now + n.start);

        gain.gain.setValueAtTime(0.70 * volumeScale, now + n.start);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur);
      });
    } else if (tone === "double_beep") {
      // Clear Double Digital Beep
      const beeps = [0, 0.18];
      beeps.forEach((bStart) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(1050, now + bStart);

        gain.gain.setValueAtTime(0.50 * volumeScale, now + bStart);
        gain.gain.exponentialRampToValueAtTime(0.001, now + bStart + 0.12);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + bStart);
        osc.stop(now + bStart + 0.12);
      });
    } else {
      // Default: "chime" (E5 -> A5 -> D6 -> E6 sequence)
      const notes = [
        { freq: 659.25, start: 0.00, duration: 0.20 },
        { freq: 880.00, start: 0.12, duration: 0.25 },
        { freq: 1174.66, start: 0.25, duration: 0.35 },
        { freq: 1318.51, start: 0.40, duration: 0.50 }
      ];

      notes.forEach((n) => {
        // Primary Oscillator
        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(n.freq, now + n.start);

        gain1.gain.setValueAtTime(0.90 * volumeScale, now + n.start);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.duration);

        osc1.connect(gain1);
        gain1.connect(audioCtx.destination);

        osc1.start(now + n.start);
        osc1.stop(now + n.start + n.duration);

        // Secondary Oscillator
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(n.freq * 2, now + n.start);

        gain2.gain.setValueAtTime(0.50 * volumeScale, now + n.start);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.duration);

        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);

        osc2.start(now + n.start);
        osc2.stop(now + n.start + n.duration);
      });
    }
  } catch (err) {
    console.warn("Web Audio API notification error:", err);
  }
};

export const playLoudWorkerAlertSound = (overrideVolume?: number, overrideTone?: string) => {
  try {
    if (overrideVolume === undefined) {
      if (isMasterAudioMuted() || !isNotificationAudioEnabled()) return;
    } else if (overrideVolume <= 0) {
      return;
    }

    const volumeScale = overrideVolume !== undefined 
      ? Math.max(0, Math.min(100, overrideVolume)) / 100 
      : getAudioVolumeScale(AUDIO_STORAGE_KEYS.NOTIF_VOLUME, 95);

    if (volumeScale <= 0) return;

    const audioCtx = getUnlockedAudioContext();
    if (!audioCtx) {
      playSyncNotificationSound(overrideVolume, overrideTone);
      return;
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;

    // Distinctive High-Resonance 3-Stage Alert Chime for Worker Submissions (F#5 -> A#5 -> C#6 -> F#6)
    const reportNotes = [
      { freq: 739.99, start: 0.00, dur: 0.18, gain: 0.85 }, // F#5
      { freq: 932.33, start: 0.10, dur: 0.22, gain: 0.90 }, // A#5
      { freq: 1108.73, start: 0.22, dur: 0.30, gain: 0.95 }, // C#6
      { freq: 1479.98, start: 0.36, dur: 0.55, gain: 1.00 }  // F#6 Bell Peak
    ];

    reportNotes.forEach((n) => {
      // Primary clear Sine oscillator
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gain.gain.setValueAtTime(n.gain * volumeScale, now + n.start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur);

      // Warm harmonic triangle overtone
      const harmonic = audioCtx.createOscillator();
      const hGain = audioCtx.createGain();
      harmonic.type = "triangle";
      harmonic.frequency.setValueAtTime(n.freq * 2, now + n.start);

      hGain.gain.setValueAtTime(0.40 * volumeScale, now + n.start);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

      harmonic.connect(hGain);
      hGain.connect(audioCtx.destination);

      harmonic.start(now + n.start);
      harmonic.stop(now + n.start + n.dur);
    });

    // Mobile vibration pattern for report reception
    if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate([150, 80, 250]);
    }
  } catch (err) {
    console.warn("Worker alert sound error, falling back:", err);
    playSyncNotificationSound(overrideVolume, overrideTone);
  }
};

/**
 * Play Alarm Siren / Buzzer Sound (مع التحكم المباشر بمستوى صوت الإنذار ونوع صفارة الطوارئ)
 */
export const playSirenSound = (overrideVolume?: number, overrideTone?: string) => {
  try {
    // If called automatically (no override), respect global mute and siren setting
    if (overrideVolume === undefined) {
      if (isMasterAudioMuted() || !isSirenAudioEnabled()) return;
    } else if (overrideVolume <= 0) {
      return;
    }

    const volumeScale = overrideVolume !== undefined 
      ? Math.max(0, Math.min(100, overrideVolume)) / 100 
      : getAudioVolumeScale(AUDIO_STORAGE_KEYS.ALARM_VOLUME, 90);

    if (volumeScale <= 0) return; // Muted

    const audioCtx = getUnlockedAudioContext();
    if (!audioCtx) return;

    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const tone = overrideTone || getAudioToneSetting(AUDIO_STORAGE_KEYS.ALARM_TONE, "industrial");
    const now = audioCtx.currentTime;

    if (tone === "piercing") {
      // High-Frequency Rapid Piercing Beep Siren
      const pulses = [0, 0.2, 0.4, 0.6];
      pulses.forEach((p) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(2400, now + p);
        osc.frequency.exponentialRampToValueAtTime(1800, now + p + 0.15);

        gain.gain.setValueAtTime(0.85 * volumeScale, now + p);
        gain.gain.exponentialRampToValueAtTime(0.01, now + p + 0.15);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + p);
        osc.stop(now + p + 0.15);
      });
    } else if (tone === "pulsing") {
      // Low Deep Horn Sweep
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.linearRampToValueAtTime(750, now + 0.4);
      osc.frequency.linearRampToValueAtTime(350, now + 0.8);

      gain.gain.setValueAtTime(0.95 * volumeScale, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.85);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.85);
    } else if (tone === "dual_horn") {
      // Alternating Dual Heavy Horn
      const bursts = [
        { f: 600, t: 0, d: 0.3 },
        { f: 1200, t: 0.35, d: 0.3 },
        { f: 600, t: 0.70, d: 0.3 }
      ];
      bursts.forEach((b) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(b.f, now + b.t);

        gain.gain.setValueAtTime(0.80 * volumeScale, now + b.t);
        gain.gain.exponentialRampToValueAtTime(0.01, now + b.t + b.d);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + b.t);
        osc.stop(now + b.t + b.d);
      });
    } else {
      // Default: "industrial" (3 Piercing Sawtooth + Square Pulses)
      const createPulse = (startTime: number, freqStart: number, freqPeak: number) => {
        // Primary Sawtooth
        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(freqStart, now + startTime);
        osc1.frequency.linearRampToValueAtTime(freqPeak, now + startTime + 0.18);
        osc1.frequency.linearRampToValueAtTime(freqStart, now + startTime + 0.36);

        gain1.gain.setValueAtTime(0.90 * volumeScale, now + startTime);
        gain1.gain.exponentialRampToValueAtTime(0.01, now + startTime + 0.40);

        osc1.connect(gain1);
        gain1.connect(audioCtx.destination);
        osc1.start(now + startTime);
        osc1.stop(now + startTime + 0.40);

        // Secondary Square
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = "square";
        osc2.frequency.setValueAtTime(freqStart * 1.5, now + startTime);
        osc2.frequency.linearRampToValueAtTime(freqPeak * 1.5, now + startTime + 0.18);
        osc2.frequency.linearRampToValueAtTime(freqStart * 1.5, now + startTime + 0.36);

        gain2.gain.setValueAtTime(0.45 * volumeScale, now + startTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, now + startTime + 0.40);

        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start(now + startTime);
        osc2.stop(now + startTime + 0.40);
      };

      createPulse(0, 880, 1500);
      createPulse(0.42, 980, 1700);
      createPulse(0.84, 1080, 1900);
    }

    // Vibration feedback on supported mobile/touch devices
    if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate([300, 100, 300, 100, 400]);
    }
  } catch (err) {
    console.warn("Web Audio API siren error:", err);
  }
};

// Emergency Siren Loop State
let emergencyLoopInterval: any = null;

export const startEmergencySirenLoop = (overrideVolume?: number, overrideTone?: string) => {
  stopEmergencySirenLoop();

  // Emergency SOS alarms must always play loudly
  const audioCtx = getUnlockedAudioContext();
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }

  const vol = overrideVolume !== undefined ? overrideVolume : Math.max(0.85, getAudioVolumeScale(AUDIO_STORAGE_KEYS.ALARM_VOLUME, 95));
  playSirenSound(vol, overrideTone);

  emergencyLoopInterval = setInterval(() => {
    const ctx = getUnlockedAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    playSirenSound(vol, overrideTone);

    if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
      try {
        window.navigator.vibrate([400, 150, 400, 150, 600]);
      } catch (e) {}
    }
  }, 2400);
};

export const stopEmergencySirenLoop = () => {
  if (emergencyLoopInterval) {
    clearInterval(emergencyLoopInterval);
    emergencyLoopInterval = null;
  }
};

export const isEmergencySirenActive = () => {
  return emergencyLoopInterval !== null;
};

// Global listener for muting all sounds when audio is disabled
if (typeof window !== "undefined") {
  const handleAudioSetting = () => {
    if (isMasterAudioMuted()) {
      stopEmergencySirenLoop();
    }
  };
  window.addEventListener("storage", (e) => {
    if (e.key === "kf_sync_audio_enabled" || e.key === "kf_master_audio_muted" || e.key === "kf_siren_enabled") {
      handleAudioSetting();
    }
  });
  window.addEventListener("audio-setting-changed", handleAudioSetting);
}




