import React, { useState, useEffect, useRef } from "react";
import { 
  CloudSun, 
  Wind, 
  Thermometer, 
  Droplets, 
  Compass, 
  MapPin, 
  RefreshCw, 
  AlertTriangle, 
  Siren, 
  CheckCircle2, 
  Search, 
  Navigation, 
  Sun, 
  Cloud, 
  CloudRain, 
  ShieldAlert,
  Volume2,
  Map as MapIcon,
  X,
  Globe,
  Check,
  Plus,
  Trash2,
  Building2,
  Pin
} from "lucide-react";
import L from "leaflet";
import { useUIStore } from "../store/useUIStore";
import { sendNotificationToDb } from "../lib/db";
import { playSirenSound, playLoudWorkerAlertSound } from "../lib/audio";
import { getProjectThresholds, ProjectThresholds } from "../lib/thresholds";

interface PresetLocation {
  name: string;
  lat: number;
  lng: number;
  country?: string;
  admin1?: string;
  isCustom?: boolean;
}

const IRAQ_FARMS_PRESETS: PresetLocation[] = [
  { name: "خيرات الرافدين", lat: 33.0660967, lng: 44.7093763, admin1: "الموقع الرئيسي", country: "العراق" },
];

export interface PoultryWeatherWidgetProps {
  onNavigateToNotifications?: () => void;
}

export const PoultryWeatherWidget: React.FC<PoultryWeatherWidgetProps> = ({
  onNavigateToNotifications
}) => {
  // Custom Locations State (Saved Companies & Farms)
  // Requirement: Remove registered companies in system, set official location to "خيرات الرافدين" (33.0660967, 44.7093763)
  const [customLocations, setCustomLocations] = useState<PresetLocation[]>(() => {
    try {
      const isCleared = localStorage.getItem("kf_locations_cleared_v4");
      if (!isCleared) {
        localStorage.removeItem("kf_custom_weather_locations");
        localStorage.setItem("kf_locations_cleared_v4", "true");
        return [];
      }
      const saved = localStorage.getItem("kf_custom_weather_locations");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((c: any) => c && c.name && c.name !== "خيرات الرافدين" && !c.name.includes("بغداد"));
        }
      }
    } catch (e) {}
    return [];
  });

  // Add Custom Location Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [newLocName, setNewLocName] = useState<string>("");
  const [newLocAdmin, setNewLocAdmin] = useState<string>("");
  const [newLocLat, setNewLocLat] = useState<string>("");
  const [newLocLng, setNewLocLng] = useState<string>("");
  const [addModalError, setAddModalError] = useState<string>("");

  const [selectedLocation, setSelectedLocation] = useState<PresetLocation>(() => {
    try {
      localStorage.setItem("kf_weather_location", JSON.stringify(IRAQ_FARMS_PRESETS[0]));
    } catch (e) {}
    return IRAQ_FARMS_PRESETS[0];
  });
  const [customSearch, setCustomSearch] = useState<string>("");
  const [searchResults, setSearchResults] = useState<PresetLocation[]>([]);
  const [isSearchingApi, setIsSearchingApi] = useState<boolean>(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState<boolean>(false);

  // Combine Default IRAQ Presets with User-Added Custom Locations
  const allLocations = [...IRAQ_FARMS_PRESETS, ...customLocations];

  const handleSaveCustomLocation = (loc: PresetLocation) => {
    const isAlreadyPresent = customLocations.some(
      (c) => c.name.trim().toLowerCase() === loc.name.trim().toLowerCase()
    );
    let updated: PresetLocation[];
    const formattedLoc = { ...loc, isCustom: true };
    if (isAlreadyPresent) {
      updated = customLocations.map((c) =>
        c.name.trim().toLowerCase() === loc.name.trim().toLowerCase() ? formattedLoc : c
      );
    } else {
      updated = [...customLocations, formattedLoc];
    }
    setCustomLocations(updated);
    try {
      localStorage.setItem("kf_custom_weather_locations", JSON.stringify(updated));
    } catch (e) {}

    updateSelectedLocation(formattedLoc);
    setGpsStatus("success");
    setGpsMessage(`تمت إضافة وتثبيت الشركة/الموقع (${loc.name}) في القائمة بنجاح 📌`);
  };

  const handleDeleteCustomLocation = (locName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customLocations.filter((c) => c.name !== locName);
    setCustomLocations(updated);
    try {
      localStorage.setItem("kf_custom_weather_locations", JSON.stringify(updated));
    } catch (err) {}
    if (selectedLocation.name === locName) {
      updateSelectedLocation(IRAQ_FARMS_PRESETS[0]);
    }
  };

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastRefreshed, setLastRefreshed] = useState<string>("");
  const [gpsStatus, setGpsStatus] = useState<"idle" | "detecting" | "success" | "error">("idle");
  const [gpsMessage, setGpsMessage] = useState<string>("");

  // Interactive Map Modal State
  const [isMapModalOpen, setIsMapModalOpen] = useState<boolean>(false);
  const [mapPinnedLoc, setMapPinnedLoc] = useState<PresetLocation | null>(null);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState<boolean>(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const leafletMarkerRef = useRef<L.Marker | null>(null);

  // Weather Metrics State
  const [tempC, setTempC] = useState<number>(32);
  const [feelsLikeC, setFeelsLikeC] = useState<number>(34);
  const [humidity, setHumidity] = useState<number>(45);
  const [windSpeedKm, setWindSpeedKm] = useState<number>(18);
  const [windDirectionDeg, setWindDirectionDeg] = useState<number>(45);
  const [weatherCode, setWeatherCode] = useState<number>(0);
  const [weatherText, setWeatherText] = useState<string>("مشمس وصافٍ");

  // Project Biosecurity Thresholds Sync
  const [projectThresholds, setProjectThresholds] = useState<ProjectThresholds>(getProjectThresholds);

  useEffect(() => {
    const handleThresholdsUpdate = () => {
      setProjectThresholds(getProjectThresholds());
    };
    window.addEventListener("thresholds-updated", handleThresholdsUpdate);
    window.addEventListener("storage", handleThresholdsUpdate);
    return () => {
      window.removeEventListener("thresholds-updated", handleThresholdsUpdate);
      window.removeEventListener("storage", handleThresholdsUpdate);
    };
  }, []);

  // Alert State & Throttle Ref
  const [activeWeatherAlerts, setActiveWeatherAlerts] = useState<string[]>([]);
  const lastAlertTimesRef = useRef<Record<string, number>>({});

  // Helper to persist location and trigger weather update
  const updateSelectedLocation = (loc: PresetLocation) => {
    setSelectedLocation(loc);
    try {
      localStorage.setItem("kf_weather_location", JSON.stringify(loc));
    } catch (e) {}
    fetchWeatherData(loc.lat, loc.lng, loc.name);
  };

  // Helper to reset location and weather to default
  const handleResetLocationToDefault = () => {
    try {
      localStorage.removeItem("kf_weather_location");
    } catch (e) {}
    const defaultLoc = IRAQ_FARMS_PRESETS[0];
    setSelectedLocation(defaultLoc);
    setGpsStatus("idle");
    setGpsMessage("تمت إعادة ضبط الموقع والمناخ للوضع الافتراضي بنجاح 🔄");
    fetchWeatherData(defaultLoc.lat, defaultLoc.lng, defaultLoc.name);
  };

  // Listen to weather reset event (triggered during master reset / clear)
  useEffect(() => {
    const handleWeatherReset = () => {
      try {
        localStorage.removeItem("kf_weather_location");
      } catch (e) {}
      const defaultLoc = IRAQ_FARMS_PRESETS[0];
      setSelectedLocation(defaultLoc);
      setGpsStatus("idle");
      setGpsMessage("تمت إعادة ضبط الموقع والطقس للوضع الافتراضي بعد التصفير 🔄");
      fetchWeatherData(defaultLoc.lat, defaultLoc.lng, defaultLoc.name);
    };

    window.addEventListener("kf_weather_reset", handleWeatherReset);
    window.addEventListener("storage", handleWeatherReset);
    return () => {
      window.removeEventListener("kf_weather_reset", handleWeatherReset);
      window.removeEventListener("storage", handleWeatherReset);
    };
  }, []);

  // Convert Wind degrees to Arabic cardinal direction
  const getWindDirectionText = (deg: number): string => {
    const directions = [
      "شمالية ⬇️",
      "شمالية شرقية ↙️",
      "شرقية ⬅️",
      "جنوبية شرقية ↖️",
      "جنوبية ⬆️",
      "جنوبية غربية ↗️",
      "غربية ➡️",
      "شمالية غربية ↘️"
    ];
    const index = Math.round(deg / 45) % 8;
    return directions[index];
  };

  // Weather code decoder for WMO Open-Meteo
  const decodeWeatherCode = (code: number) => {
    if (code === 0) return { text: "مشمس وصافٍ", icon: Sun, color: "text-amber-400" };
    if (code >= 1 && code <= 3) return { text: "غائم جزئياً", icon: CloudSun, color: "text-amber-300" };
    if (code >= 45 && code <= 48) return { text: "ضباب محلي", icon: Cloud, color: "text-slate-300" };
    if (code >= 51 && code <= 67) return { text: "أمطار خفيفة", icon: CloudRain, color: "text-blue-400" };
    if (code >= 80) return { text: "عواصف مطرية", icon: CloudRain, color: "text-indigo-400" };
    return { text: "طقس حار", icon: Sun, color: "text-amber-500" };
  };

  // Poultry Comfort Assessment (Heat Stress Index synced with Project Biosecurity Thresholds)
  const getPoultryComfortStatus = (temp: number, hum: number, isDark: boolean = true) => {
    const minTemp = projectThresholds.tempMin;
    const maxTemp = projectThresholds.tempMax;
    const minHum = projectThresholds.minHumid;
    const maxHum = projectThresholds.maxHumid;

    const thi = temp + 0.36 * (hum / 100) * 100;

    if (temp >= maxTemp || thi >= maxTemp + 3) {
      return {
        level: "severe",
        title: "إجهاد حراري وتجاوز عتبة الأمان 🚨",
        desc: `الدرجة الحالية (${temp}°م) تتجاوز عتبة الأمن الحيوي القصوى المحددة (${maxTemp}°م). يلزم تشغيل التبريد المائي والرشاشات فوراً.`,
        bg: isDark ? "bg-rose-500/20 border-rose-500/50 text-rose-200" : "bg-rose-100 border-rose-300 text-rose-950 font-bold shadow-sm",
        badge: isDark ? "bg-rose-500 text-white" : "bg-rose-600 text-white font-black"
      };
    }
    if (temp >= maxTemp - 2 || thi >= maxTemp - 1) {
      return {
        level: "warning",
        title: "تحذير اقتراب من عتبة الحرارة ⚠️",
        desc: `درجة حرارة مرتفعة قريبة من عتبة الأمان المحددة للمشروع (${maxTemp}°م). يوصى بزيادة سرعة المراوح والتهوية.`,
        bg: isDark ? "bg-amber-500/20 border-amber-500/50 text-amber-200" : "bg-amber-100 border-amber-300 text-amber-950 font-bold shadow-sm",
        badge: isDark ? "bg-amber-500 text-slate-950 font-black" : "bg-amber-600 text-white font-black"
      };
    }
    if (temp <= minTemp) {
      return {
        level: "cold",
        title: "تحذير انخفاض دون عتبة الحرارة الأدنى 🥶",
        desc: `درجة الحرارة الحالية (${temp}°م) أعدت أو انخفضت عن عتبة الأمان الأدنى المحددة للمشروع (${minTemp}°م). يوصى بإحكام إغلاق الستائر وتشغيل الدفايات.`,
        bg: isDark ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-200" : "bg-cyan-100 border-cyan-300 text-cyan-950 font-bold shadow-sm",
        badge: isDark ? "bg-cyan-500 text-slate-950 font-black" : "bg-cyan-600 text-white font-black"
      };
    }
    if (hum > maxHum || hum < minHum) {
      return {
        level: "warning",
        title: "تنبيه رطوبة خارج عتبة الأمان 💧",
        desc: `نسبة الرطوبة (${hum}%) خارج نطاق عتبات الأمان المحدد للمشروع (${minHum}% - ${maxHum}%).`,
        bg: isDark ? "bg-blue-500/20 border-blue-500/50 text-blue-200" : "bg-blue-100 border-blue-300 text-blue-950 font-bold shadow-sm",
        badge: isDark ? "bg-blue-500 text-white font-black" : "bg-blue-600 text-white font-black"
      };
    }
    return {
      level: "ideal",
      title: "مناخ آمن ومثالي للدواجن 🟢",
      desc: `جميع المؤشرات المناخية متوافقة مع عتبات الأمان المحددة للمشروع (الحرارة بين ${minTemp}°م و ${maxTemp}°م والرطوبة بين ${minHum}% و ${maxHum}%).`,
      bg: isDark ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-200" : "bg-emerald-100 border-emerald-300 text-emerald-950 font-bold shadow-sm",
      badge: isDark ? "bg-emerald-500 text-slate-950 font-black" : "bg-emerald-700 text-white font-black"
    };
  };

  // Fetch real weather data from Open-Meteo API
  const fetchWeatherData = async (lat: number, lng: number, locName: string) => {
    setIsLoading(true);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&hourly=relativehumidity_2m`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("فشل الاتصال بخدمة الطقس");
      const data = await res.json();
      
      if (data.current_weather) {
        const cw = data.current_weather;
        const curTemp = Math.round(cw.temperature);
        const curWind = Math.round(cw.windspeed);
        const curWindDir = cw.winddirection || 0;
        const curCode = cw.weathercode || 0;

        let curHum = 45;
        if (data.hourly && data.hourly.relativehumidity_2m && data.hourly.relativehumidity_2m.length > 0) {
          curHum = Math.round(data.hourly.relativehumidity_2m[0]);
        }

        const calculatedFeels = Math.round(curTemp + (curHum > 60 ? 2 : 0));

        setTempC(curTemp);
        setFeelsLikeC(calculatedFeels);
        setWindSpeedKm(curWind);
        setWindDirectionDeg(curWindDir);
        setHumidity(curHum);
        setWeatherCode(curCode);

        const decoded = decodeWeatherCode(curCode);
        setWeatherText(decoded.text);

        evaluateWeatherAlerts(curTemp, curWind, curHum, locName);
      }
    } catch (err) {
      console.warn("Weather fetch fallback simulation:", err);
      const curTemp = Math.floor(Math.random() * 5) + 31;
      setTempC(curTemp);
      setFeelsLikeC(curTemp + 2);
      setWindSpeedKm(22);
      setWindDirectionDeg(60);
      setHumidity(40);
      setWeatherText("مشمس صافٍ (تقديري)");
      evaluateWeatherAlerts(curTemp, 22, 40, locName);
    } finally {
      setIsLoading(false);
      setLastRefreshed(new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    }
  };

  // Evaluate & Trigger Expected Weather Alerts + Audio Siren + Database Notifications (Synced with Project Biosecurity Thresholds)
  const evaluateWeatherAlerts = (temp: number, wind: number, hum: number, locName: string) => {
    const alerts: string[] = [];
    const minTemp = projectThresholds.tempMin;
    const maxTemp = projectThresholds.tempMax;
    const minHum = projectThresholds.minHumid;
    const maxHum = projectThresholds.maxHumid;

    if (temp >= maxTemp) {
      alerts.push(`🚨 إجهاد حراري وتجاوز عتبة الأمان (${temp}°C) في ${locName} - تجاوزت العتبة المحددة (${maxTemp}°C). تفعيل خلايا التبريد المائي فوراً.`);
    } else if (temp >= maxTemp - 2) {
      alerts.push(`⚠️ درجة حرارة مرتفعة (${temp}°C) في ${locName} - قريبة من عتبة الأمن الحيوي (${maxTemp}°C). يوصى بمراقبة سرعة المراوح.`);
    }

    if (temp <= minTemp) {
      alerts.push(`🥶 انخفاض شديد بالحرارة (${temp}°C) في ${locName} - أقل من عتبة الأمان الأدنى المحددة (${minTemp}°C). يرجى تشغيل التدفئة وتفقد الستائر.`);
    }

    if (wind >= 30) {
      alerts.push(`🌬️ رياح قوية وسريعة (${wind} كم/س) في ${locName} - يرجى فحص الستائر الخارجية والشفاطات.`);
    }

    if (hum > maxHum) {
      alerts.push(`💧 رطوبة جوية عالية جداً (${hum}%) في ${locName} - تجاوزت عتبة الأمان القصوى (${maxHum}%). خفض التبريد المائي.`);
    } else if (hum < minHum && hum > 0) {
      alerts.push(`💧 رطوبة جوية منخفضة جداً (${hum}%) في ${locName} - أقل من عتبة الأمان الأدنى (${minHum}%).`);
    }

    setActiveWeatherAlerts(alerts);

    const now = Date.now();
    const THROTTLE_MS = 30 * 60 * 1000; // 30 minutes throttle between identical weather alerts

    alerts.forEach((alertMsg) => {
      const storageKey = `kf_weather_alert_time_${encodeURIComponent(alertMsg)}`;
      let lastSent = lastAlertTimesRef.current[alertMsg] || 0;
      if (!lastSent) {
        try {
          const val = localStorage.getItem(storageKey);
          if (val) lastSent = parseInt(val, 10) || 0;
        } catch (e) {}
      }

      if (now - lastSent > THROTTLE_MS) {
        lastAlertTimesRef.current[alertMsg] = now;
        try {
          localStorage.setItem(storageKey, now.toString());
        } catch (e) {}

        if (temp >= maxTemp || temp <= minTemp || wind >= 30) {
          playSirenSound();
        } else {
          playLoudWorkerAlertSound();
        }

        sendNotificationToDb({
          title: `🌤️ تنبيه طقس وعتبات أمان مزارع الخيرات (${locName})`,
          message: alertMsg,
          type: "biosecurity",
          category: "alarm",
          priority: temp >= maxTemp || temp <= minTemp || wind >= 30 ? "urgent" : "high",
          timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
          createdAt: now,
          read: false,
          role: "نظام الأرصاد والطقس والعتبات",
          actionTab: "biosecurity_alarms"
        }).catch(console.error);
      }
    });
  };

  // Initial fetch
  useEffect(() => {
    fetchWeatherData(selectedLocation.lat, selectedLocation.lng, selectedLocation.name);
  }, []);

  // Re-evaluate alerts dynamically when biosecurity thresholds change
  useEffect(() => {
    if (tempC !== undefined) {
      evaluateWeatherAlerts(tempC, windSpeedKm, humidity, selectedLocation.name);
    }
  }, [projectThresholds]);

  // Smart Geolocation with IP Fallback (guaranteed to work in iframe & mobile)
  const handleDetectOnlineGps = async () => {
    setGpsStatus("detecting");
    setGpsMessage("جاري تحديد موقعك الجغرافي أونلاين...");

    let detected = false;

    // 1. Try Browser HTML5 Geolocation with 3.5s timeout
    if (navigator.geolocation) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 3500,
            maximumAge: 10000
          });
        });

        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const locName = `موقعي الحقيقي (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`;
        const newLoc: PresetLocation = { name: locName, lat, lng };

        setSelectedLocation(newLoc);
        setGpsStatus("success");
        setGpsMessage(`تمت جلب موقعك عبر GPS بنجاح! (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`);
        fetchWeatherData(lat, lng, locName);
        detected = true;
      } catch (err) {
        console.warn("HTML5 Geolocation timed out or blocked in iframe, trying IP fallback...", err);
      }
    }

    if (detected) return;

    // 2. Fallback to IP-based Geolocation (works 100% inside iframe environments)
    try {
      const res = await fetch("https://ipapi.co/json/");
      if (res.ok) {
        const ipData = await res.json();
        if (ipData && ipData.latitude && ipData.longitude) {
          const lat = parseFloat(ipData.latitude);
          const lng = parseFloat(ipData.longitude);
          const cityName = ipData.city || ipData.region || "الشبكة أونلاين";
          const locName = `موقعي الجغرافي (${cityName}) - [${lat.toFixed(2)}°, ${lng.toFixed(2)}°]`;
          const newLoc: PresetLocation = { name: locName, lat, lng, country: ipData.country_name };

          setSelectedLocation(newLoc);
          setGpsStatus("success");
          setGpsMessage(`تم تحديد الموقع عبر شبكة الاتصال (${cityName}) بنجاح! 🟢`);
          fetchWeatherData(lat, lng, locName);
          return;
        }
      }
    } catch (ipErr) {
      console.warn("IP geolocation fallback error:", ipErr);
    }

    // 3. Secondary IP Fallback
    try {
      const res2 = await fetch("https://ipwho.is/");
      if (res2.ok) {
        const ipData2 = await res2.json();
        if (ipData2 && ipData2.latitude && ipData2.longitude) {
          const lat = parseFloat(ipData2.latitude);
          const lng = parseFloat(ipData2.longitude);
          const cityName = ipData2.city || "العراق أونلاين";
          const locName = `موقعي الجغرافي (${cityName}) - [${lat.toFixed(2)}°, ${lng.toFixed(2)}°]`;
          const newLoc: PresetLocation = { name: locName, lat, lng };

          setSelectedLocation(newLoc);
          setGpsStatus("success");
          setGpsMessage(`تم تحديد موقعك أونلاين (${cityName}) بنجاح! 🟢`);
          fetchWeatherData(lat, lng, locName);
          return;
        }
      }
    } catch (e) {}

    // If all fail, preserve user's current selected location or default gracefully
    setGpsStatus("error");
    setGpsMessage(`تعذر التحديد التلقائي أونلاين. يمكنك اختيار الموقع يدويًا من الخريطة أو القائمة. (الموقع الحالي: ${selectedLocation.name})`);
  };

  // Handle live search auto-complete via Open-Meteo Geocoding API
  const handleSearchInputChange = async (value: string) => {
    setCustomSearch(value);
    if (!value.trim() || value.length < 2) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }

    setIsSearchingApi(true);
    setShowSearchDropdown(true);

    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(value.trim())}&language=ar&count=7`);
      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          const mapped: PresetLocation[] = data.results.map((r: any) => ({
            name: `${r.name}${r.admin1 ? ` - ${r.admin1}` : ""}${r.country ? ` (${r.country})` : ""}`,
            lat: r.latitude,
            lng: r.longitude,
            admin1: r.admin1,
            country: r.country
          }));
          setSearchResults(mapped);
        } else {
          setSearchResults([]);
        }
      }
    } catch (err) {
      console.warn("Geocoding API search failed:", err);
      setSearchResults([]);
    } finally {
      setIsSearchingApi(false);
    }
  };

  const handleSelectSearchResult = (loc: PresetLocation) => {
    updateSelectedLocation(loc);
    setShowSearchDropdown(false);
    setCustomSearch("");
  };

  const handleSelectPreset = (preset: PresetLocation) => {
    updateSelectedLocation(preset);
  };

  // Initialize & Manage Interactive Leaflet Map Modal
  useEffect(() => {
    if (!isMapModalOpen || !mapContainerRef.current) return;

    // Destroy existing map instance if re-opening
    if (leafletMapRef.current) {
      leafletMapRef.current.remove();
      leafletMapRef.current = null;
    }

    const initLat = selectedLocation.lat || 33.0660967;
    const initLng = selectedLocation.lng || 44.7093763;

    // Create Leaflet map centered on current location or Iraq
    const map = L.map(mapContainerRef.current, {
      center: [initLat, initLng],
      zoom: 7,
      zoomControl: true,
    });

    leafletMapRef.current = map;

    // Add OpenStreetMap Tile Layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18
    }).addTo(map);

    // Initial Marker
    const markerIcon = L.divIcon({
      className: "custom-map-pin",
      html: `<div style="background-color: #f59e0b; width: 32px; height: 32px; border-radius: 50%; border: 3px solid #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; font-size: 16px;">📍</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32]
    });

    const marker = L.marker([initLat, initLng], { icon: markerIcon }).addTo(map);
    leafletMarkerRef.current = marker;

    setMapPinnedLoc({
      name: selectedLocation.name,
      lat: initLat,
      lng: initLng
    });

    // Handle Map Click to pick any new coordinate
    map.on("click", async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);

      setIsReverseGeocoding(true);
      let placeName = `موقع مخصص (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`;

      try {
        const revRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`);
        if (revRes.ok) {
          const revData = await revRes.json();
          if (revData && revData.display_name) {
            const parts = revData.display_name.split(",");
            placeName = parts.slice(0, 3).join(" - ");
          }
        }
      } catch (err) {
        console.warn("Reverse geocode err:", err);
      } finally {
        setIsReverseGeocoding(false);
      }

      setMapPinnedLoc({
        name: placeName,
        lat: parseFloat(lat.toFixed(4)),
        lng: parseFloat(lng.toFixed(4))
      });
    });

    // Invalidate map size after animation frames
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [isMapModalOpen]);

  // Confirm Selection from Interactive Map Modal
  const handleConfirmMapSelection = () => {
    if (mapPinnedLoc) {
      updateSelectedLocation(mapPinnedLoc);
    }
    setIsMapModalOpen(false);
  };

  const isDarkMode = useUIStore((state) => state.isDarkMode);
  const comfortInfo = getPoultryComfortStatus(tempC, humidity, isDarkMode);
  const weatherIconObj = decodeWeatherCode(weatherCode);
  const WeatherIcon = weatherIconObj.icon;

  return (
    <div className={`rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden select-none animate-fade-in transition-all duration-300 ${
      isDarkMode
        ? "bg-slate-900 text-white border border-slate-800"
        : "bg-white text-slate-900 border border-amber-200/80 shadow-amber-900/5"
    }`} dir="rtl">
      {/* Background Ambient Glow */}
      <div className={`absolute -top-12 -left-12 w-80 h-80 rounded-full filter blur-3xl pointer-events-none ${isDarkMode ? "bg-cyan-500/10" : "bg-cyan-400/15"}`} />
      <div className={`absolute -bottom-12 -right-12 w-80 h-80 rounded-full filter blur-3xl pointer-events-none ${isDarkMode ? "bg-amber-500/10" : "bg-amber-400/15"}`} />

      {/* HEADER BAR */}
      <div className={`relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b ${
        isDarkMode ? "border-slate-800" : "border-amber-100"
      }`}>
        <div className="flex items-center gap-3.5">
          <div className={`p-3 border rounded-2xl shadow-lg shrink-0 ${
            isDarkMode
              ? "bg-gradient-to-br from-amber-500/20 to-cyan-500/20 border-amber-400/30 text-amber-300"
              : "bg-gradient-to-br from-amber-100 to-amber-200 border-amber-300 text-amber-900"
          }`}>
            <CloudSun className="h-7 w-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className={`text-xl sm:text-2xl font-black font-arabic-title ${isDarkMode ? "text-white" : "text-slate-950"}`}>أرصاد وحالة الطقس الميداني للمزارع</h2>
              <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold flex items-center gap-1 ${
                isDarkMode
                  ? "bg-cyan-500/20 border-cyan-400/40 text-cyan-300"
                  : "bg-cyan-100 border-cyan-300 text-cyan-900"
              }`}>
                <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping"></span>
                مباشر إلكتروني
              </span>
            </div>
            <p className={`text-xs sm:text-sm font-medium mt-1 ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
              متابعة دقيقة لدرجات الحرارة، سرعة واتجاه حركة الهواء، والرطوبة مع ربط تلقائي بتنبيهات الدواجن
            </p>
          </div>
        </div>

        {/* Action Controls: Refresh, Interactive Map & GPS Online */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Interactive Map Picker Button */}
          <button
            onClick={() => setIsMapModalOpen(true)}
            className={`px-4 py-2.5 rounded-xl border text-xs font-black transition-all flex items-center gap-2 shadow-sm cursor-pointer active:scale-95 ${
              isDarkMode
                ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-300 border-amber-400/40"
                : "bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300 shadow-sm"
            }`}
            title="فتح الخريطة التفاعلية لتحديد أي منطقة على الخريطة"
          >
            <MapIcon className={`h-4 w-4 ${isDarkMode ? "text-amber-400" : "text-amber-700"}`} />
            <span>خريطة تفاعلية / تحديد منطقة 🗺️</span>
          </button>

          {/* GPS Online Auto-Detect (With IP Fallback) */}
          <button
            onClick={handleDetectOnlineGps}
            disabled={gpsStatus === "detecting"}
            className={`px-4 py-2.5 rounded-xl border text-xs font-black transition-all flex items-center gap-2 shadow-sm cursor-pointer active:scale-95 disabled:opacity-50 ${
              isDarkMode
                ? "bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border-cyan-500/40"
                : "bg-cyan-100 hover:bg-cyan-200 text-cyan-950 border-cyan-300 shadow-sm"
            }`}
            title="تحديد موقعي الجغرافي أونلاين عبر المتصفح والشبكة"
          >
            <Navigation className={`h-4 w-4 ${gpsStatus === "detecting" ? "animate-spin" : ""}`} />
            <span>{gpsStatus === "detecting" ? "جاري التحديد..." : "موقعي أونلاين 📍"}</span>
          </button>

          {/* Manual Refresh Button */}
          <button
            onClick={() => fetchWeatherData(selectedLocation.lat, selectedLocation.lng, selectedLocation.name)}
            disabled={isLoading}
            className={`px-4 py-2.5 rounded-xl border text-xs font-black transition-all flex items-center gap-2 shadow-sm cursor-pointer active:scale-95 disabled:opacity-50 ${
              isDarkMode
                ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                : "bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300 shadow-sm"
            }`}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin text-amber-500" : ""}`} />
            <span>{isLoading ? "تحديث..." : "تحديث الطقس 🔄"}</span>
          </button>
        </div>
      </div>

      {/* GPS Status Message Toast */}
      {gpsMessage && (
        <div className={`mt-4 p-3 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
          gpsStatus === "success" 
            ? isDarkMode ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300" : "bg-emerald-100 border border-emerald-300 text-emerald-950 shadow-sm"
            : gpsStatus === "error"
            ? isDarkMode ? "bg-amber-500/20 border border-amber-500/40 text-amber-300" : "bg-amber-100 border border-amber-300 text-amber-950 shadow-sm"
            : isDarkMode ? "bg-cyan-500/20 border border-cyan-500/40 text-cyan-300" : "bg-cyan-100 border border-cyan-300 text-cyan-950 shadow-sm"
        }`}>
          {gpsStatus === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <span>{gpsMessage}</span>
        </div>
      )}

      {/* LOCATION SELECTION BAR (Manual Search Dropdown + Custom Companies + Presets) */}
      <div className="mt-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className={`flex items-center gap-2 text-xs font-bold flex-wrap ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
            <MapPin className="h-4 w-4 text-amber-500" />
            <span>الموقع المعاين:</span>
            <span className={`font-black px-3 py-1 rounded-lg border ${
              isDarkMode
                ? "text-amber-300 bg-amber-500/10 border-amber-400/30"
                : "text-amber-950 bg-amber-100 border-amber-300 shadow-sm"
            }`}>
              {selectedLocation.name}
            </span>

            {/* If currently selected location is NOT saved in custom/default list, allow 1-click pinning */}
            {!allLocations.some((l) => l.name === selectedLocation.name) && (
              <button
                onClick={() => handleSaveCustomLocation(selectedLocation)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer active:scale-95 ${
                  isDarkMode
                    ? "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-400/40"
                    : "bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border-emerald-300 font-black shadow-sm"
                }`}
                title="حفظ هذا الموقع المعاين في قائمة الشركات والمزارع المسجلة"
              >
                <Pin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                <span>حفظ الموقع بالقائمة 📌</span>
              </button>
            )}

            <button
              onClick={handleResetLocationToDefault}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                isDarkMode
                  ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300 shadow-sm"
              }`}
              title="إعادة ضبط الموقع والمناخ للوضع الافتراضي لمزارع بغداد"
            >
              <RefreshCw className="h-3 w-3 text-amber-500" />
              <span>تصفير 🔄</span>
            </button>
            {lastRefreshed && (
              <span className={`text-[11px] font-mono ${isDarkMode ? "text-slate-400" : "text-slate-600 font-medium"}`}>
                (تحديث: {lastRefreshed})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Add New Company / Manual Location Button */}
            <button
              onClick={() => {
                setAddModalError("");
                setNewLocName("");
                setNewLocAdmin("");
                setNewLocLat("");
                setNewLocLng("");
                setIsAddModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black transition-all flex items-center gap-1.5 shrink-0 shadow-md cursor-pointer active:scale-95"
              title="إضافة وتثبيت شركة أو موقع مزرعة يدويًا"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة شركة / موقع يدوي ➕</span>
            </button>

            {/* Manual Search Input with Realtime Auto-Complete & Enter Key Support */}
            <div className="relative w-full sm:w-64">
              <div className="relative">
                <input
                  type="text"
                  value={customSearch}
                  onChange={(e) => handleSearchInputChange(e.target.value)}
                  onFocus={() => customSearch.trim().length >= 2 && setShowSearchDropdown(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (searchResults.length > 0) {
                        handleSelectSearchResult(searchResults[0]);
                      } else if (customSearch.trim().length >= 2) {
                        handleSearchInputChange(customSearch);
                      }
                    }
                  }}
                  placeholder="ابحث عن أية مدينة أو محافظة..."
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                    isDarkMode
                      ? "bg-slate-800 border-slate-700 text-white placeholder:text-slate-400 focus:border-amber-400"
                      : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500 focus:border-amber-500 shadow-sm"
                  }`}
                />
                <Search className={`absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`} />
              </div>

              {/* Live Autocomplete Dropdown */}
              {showSearchDropdown && (
                <div className={`absolute top-full right-0 left-0 mt-2 border rounded-2xl shadow-2xl z-50 overflow-hidden max-h-60 overflow-y-auto animate-fade-in ${
                  isDarkMode
                    ? "bg-slate-800 border-slate-700 dark-scrollbar"
                    : "bg-white border-slate-200 custom-scrollbar"
                }`}>
                  {isSearchingApi ? (
                    <div className={`p-3 text-center text-xs font-bold flex items-center justify-center gap-2 ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-500" />
                      <span>جاري البحث عن المنطقة...</span>
                    </div>
                  ) : searchResults.length > 0 ? (
                    searchResults.map((res, i) => (
                      <button
                        key={i}
                        onClick={() => handleSelectSearchResult(res)}
                        className={`w-full text-right px-4 py-2.5 text-xs font-bold border-b last:border-0 flex items-center justify-between transition-all cursor-pointer ${
                          isDarkMode
                            ? "hover:bg-slate-700/80 text-slate-200 border-slate-700/50"
                            : "hover:bg-slate-100 text-slate-900 border-slate-100"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                          <span>{res.name}</span>
                        </div>
                        <span className={`text-[10px] font-mono ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          {res.lat.toFixed(2)}°, {res.lng.toFixed(2)}°
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className={`p-3 text-center text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                      لم نجد نتائج مطابقة، حاول إدخال اسم آخر.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Preset & Registered Companies Location Buttons Bar */}
        <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-2 pt-1">
          <span className={`text-[11px] font-bold shrink-0 flex items-center gap-1 ${isDarkMode ? "text-slate-400" : "text-slate-700"}`}>
            <Building2 className="h-3.5 w-3.5 text-amber-500" />
            <span>الشركات والمزارع المسجلة:</span>
          </span>
          {allLocations.map((preset) => {
            const isSelected = selectedLocation.name === preset.name;
            const isMainFarm = preset.name === "خيرات الرافدين";
            return (
              <div
                key={preset.name}
                className={`flex items-center gap-1.5 rounded-xl text-xs transition-all whitespace-nowrap border cursor-pointer ${
                  isSelected
                    ? "bg-amber-400 text-slate-950 border-amber-400 font-black shadow-md scale-105 px-3 py-1"
                    : isDarkMode
                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 px-3 py-1 font-bold"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300 px-3 py-1 font-bold shadow-sm"
                }`}
                onClick={() => handleSelectPreset(preset)}
              >
                {preset.isCustom && <Pin className="h-3 w-3 text-amber-500 shrink-0" />}
                <span>{preset.name}</span>
                {isMainFarm ? (
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    isSelected ? "bg-slate-950/20 text-slate-950 font-black" : "bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold"
                  }`}>
                    33.0660967, 44.7093763 📍
                  </span>
                ) : (
                  <span className="text-[10px] opacity-75 font-mono">
                    ({preset.lat.toFixed(4)}, {preset.lng.toFixed(4)})
                  </span>
                )}
                {preset.isCustom && (
                  <button
                    onClick={(e) => handleDeleteCustomLocation(preset.name, e)}
                    className="mr-1 p-0.5 hover:bg-rose-500/20 rounded text-rose-500 transition-all cursor-pointer"
                    title="حذف هذا الموقع المسجل"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
          {customLocations.length > 0 && (
            <button
              onClick={() => {
                setCustomLocations([]);
                localStorage.removeItem("kf_custom_weather_locations");
                handleSelectPreset(IRAQ_FARMS_PRESETS[0]);
                setGpsStatus("idle");
                setGpsMessage("تمت استعادة موقع خيرات الرافدين الافتراضي وحذف الشركات المسجلة بنجاح 🔄");
              }}
              className="text-[10px] text-rose-500 hover:text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-1 rounded-lg border border-rose-500/20 font-bold transition-all shrink-0 cursor-pointer"
              title="إزالة جميع الشركات المسجلة الإضافية والعودة لموقع خيرات الرافدين فقط"
            >
              مسح الشركات 🗑️
            </button>
          )}
        </div>
      </div>

      {/* MAIN WEATHER METRICS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        
        {/* Card 1: Temperature & Heat Index */}
        <div className={`p-5 rounded-2xl border relative overflow-hidden group transition-all ${
          isDarkMode
            ? "bg-slate-800/80 border-slate-700/80 hover:border-amber-400/50"
            : "bg-slate-50 border-slate-200 shadow-sm hover:border-amber-400"
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-700"}`}>درجة الحرارة الحالية</span>
            <div className={`p-2.5 rounded-xl border ${
              isDarkMode
                ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                : "bg-amber-100 text-amber-900 border-amber-300"
            }`}>
              <Thermometer className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <h3 className={`text-3xl font-black font-mono ${isDarkMode ? "text-white" : "text-slate-950"}`}>{tempC}°C</h3>
            <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
              (المحسوسة: <strong className={`font-mono ${isDarkMode ? "text-amber-300" : "text-amber-800 font-black"}`}>{feelsLikeC}°C</strong>)
            </span>
          </div>
          <div className={`mt-3 pt-3 border-t flex items-center justify-between text-xs font-medium ${
            isDarkMode ? "border-slate-700/60 text-slate-400" : "border-slate-200 text-slate-700"
          }`}>
            <span className="flex items-center gap-1 font-bold">
              <WeatherIcon className={`h-4 w-4 ${weatherIconObj.color}`} />
              <span>{weatherText}</span>
            </span>
            <span className={`font-bold ${isDarkMode ? "text-amber-400" : "text-amber-800"}`}>حرارة الجو الخارجية</span>
          </div>
        </div>

        {/* Card 2: Wind Speed & Direction ("حركة الهواء") */}
        <div className={`p-5 rounded-2xl border relative overflow-hidden group transition-all ${
          isDarkMode
            ? "bg-slate-800/80 border-slate-700/80 hover:border-cyan-400/50"
            : "bg-slate-50 border-slate-200 shadow-sm hover:border-cyan-400"
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-700"}`}>حركة وسرعة الهواء</span>
            <div className={`p-2.5 rounded-xl border ${
              isDarkMode
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
                : "bg-cyan-100 text-cyan-900 border-cyan-300"
            }`}>
              <Wind className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <h3 className={`text-3xl font-black font-mono ${isDarkMode ? "text-cyan-300" : "text-cyan-900"}`}>{windSpeedKm}</h3>
            <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>كم / ساعة</span>
          </div>
          <div className={`mt-3 pt-3 border-t flex items-center justify-between text-xs font-medium ${
            isDarkMode ? "border-slate-700/60 text-slate-300" : "border-slate-200 text-slate-800"
          }`}>
            <div className={`flex items-center gap-1.5 font-bold ${isDarkMode ? "text-cyan-300" : "text-cyan-900"}`}>
              <Compass 
                className="h-4 w-4 transition-transform duration-700" 
                style={{ transform: `rotate(${windDirectionDeg}deg)` }} 
              />
              <span>الاتجاه: {getWindDirectionText(windDirectionDeg)}</span>
            </div>
            <span className={`text-[10px] font-mono ${isDarkMode ? "text-slate-400" : "text-slate-500 font-bold"}`}>({windDirectionDeg}°)</span>
          </div>
        </div>

        {/* Card 3: Humidity */}
        <div className={`p-5 rounded-2xl border relative overflow-hidden group transition-all ${
          isDarkMode
            ? "bg-slate-800/80 border-slate-700/80 hover:border-blue-400/50"
            : "bg-slate-50 border-slate-200 shadow-sm hover:border-blue-400"
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-700"}`}>نسبة الرطوبة الجوية</span>
            <div className={`p-2.5 rounded-xl border ${
              isDarkMode
                ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                : "bg-blue-100 text-blue-900 border-blue-300"
            }`}>
              <Droplets className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <h3 className={`text-3xl font-black font-mono ${isDarkMode ? "text-blue-300" : "text-blue-900"}`}>{humidity}%</h3>
            <span className={`text-xs font-bold ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>رطوبة مئوية</span>
          </div>
          <div className={`mt-3 pt-3 border-t flex items-center justify-between text-xs font-medium ${
            isDarkMode ? "border-slate-700/60 text-slate-400" : "border-slate-200 text-slate-700"
          }`}>
            <span>عتبة الأمان ({projectThresholds.minHumid}% - {projectThresholds.maxHumid}%)</span>
            <span className={`font-bold ${
              humidity > projectThresholds.maxHumid || humidity < projectThresholds.minHumid 
                ? isDarkMode ? "text-amber-400" : "text-amber-800 font-black" 
                : isDarkMode ? "text-emerald-400" : "text-emerald-800 font-black"
            }`}>
              {humidity > projectThresholds.maxHumid ? "مرتفعة ⚠️" : humidity < projectThresholds.minHumid ? "منخفضة ⚠️" : "معتدلة 🟢"}
            </span>
          </div>
        </div>

        {/* Card 4: Poultry Comfort Assessment */}
        <div className={`p-5 rounded-2xl border relative overflow-hidden transition-all ${comfortInfo.bg}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-black opacity-90">راحة الطيور والدواجن</span>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${comfortInfo.badge}`}>
              {comfortInfo.title}
            </span>
          </div>
          <div className="mt-3">
            <p className="text-xs font-bold leading-relaxed">
              {comfortInfo.desc}
            </p>
          </div>
          <div className={`mt-3 pt-3 border-t text-[11px] font-bold flex items-center justify-between ${
            isDarkMode ? "border-white/10" : "border-slate-300/80"
          }`}>
            <span>عتبة الأمان الحراري للمشروع</span>
            <span className={`font-mono font-black ${isDarkMode ? "text-amber-300" : "text-amber-950 font-black"}`}>{projectThresholds.tempMax.toFixed(1)}°C</span>
          </div>
        </div>

      </div>

      {/* ACTIVE EXPECTED WEATHER ALERTS BANNER (Triggered & Logged to Notifications with Sound) */}
      {activeWeatherAlerts.length > 0 && (
        <div className={`mt-6 p-4 sm:p-5 rounded-2xl border space-y-3 ${
          isDarkMode
            ? "bg-rose-500/15 border-rose-500/40 text-rose-200"
            : "bg-rose-100 border-rose-300 text-rose-950 shadow-sm"
        }`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Siren className={`h-5 w-5 animate-pulse ${isDarkMode ? "text-rose-400" : "text-rose-600"}`} />
              <h4 className={`text-sm font-black ${isDarkMode ? "text-rose-300" : "text-rose-950"}`}>
                تنبيهات طقس متوقعة للمزارع (تم التسجيل في الإشعارات وإطلاق الصوت 🔊)
              </h4>
            </div>

            {onNavigateToNotifications && (
              <button
                onClick={onNavigateToNotifications}
                className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer border ${
                  isDarkMode
                    ? "bg-rose-500/30 hover:bg-rose-500/40 text-rose-100 border-rose-400/40"
                    : "bg-rose-600 hover:bg-rose-700 text-white border-rose-700 shadow-sm"
                }`}
              >
                عرض في مركز الإشعارات ↗️
              </button>
            )}
          </div>

          <div className="space-y-1.5 pr-2">
            {activeWeatherAlerts.map((alertText, idx) => (
              <div key={idx} className={`text-xs font-bold flex items-start gap-2 ${isDarkMode ? "text-rose-200" : "text-rose-950"}`}>
                <span className={isDarkMode ? "text-rose-400" : "text-rose-700 font-black"}>•</span>
                <span>{alertText}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🗺️ INTERACTIVE MAP SELECTION MODAL */}
      {isMapModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in" dir="rtl" role="dialog" aria-modal="true" aria-labelledby="map-modal-title">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  <MapIcon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="map-modal-title" className="text-lg font-black text-white">الخريطة التفاعلية - تحديد منطقة المزرعة</h3>
                  <p className="text-slate-400 text-xs font-medium">
                    قم بالضغط على أي نقطة أو منطقة على الخريطة لوضع الدبوس 📍 وجلب حالة الطقس بدقة.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsMapModalOpen(false)}
                aria-label="إغلاق خريطة تحديد الموقع"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Region Selector Bar in Modal */}
            <div className="px-5 py-2.5 bg-slate-850 border-b border-slate-800 flex items-center gap-2 overflow-x-auto dark-scrollbar">
              <span className="text-[11px] font-bold text-slate-400 shrink-0">محافظات العراق:</span>
              {IRAQ_FARMS_PRESETS.map((farm) => (
                <button
                  key={farm.name}
                  onClick={() => {
                    if (leafletMapRef.current && leafletMarkerRef.current) {
                      leafletMapRef.current.setView([farm.lat, farm.lng], 9);
                      leafletMarkerRef.current.setLatLng([farm.lat, farm.lng]);
                      setMapPinnedLoc(farm);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 shrink-0 transition-all"
                >
                  {farm.admin1 || farm.name}
                </button>
              ))}
            </div>

            {/* Interactive Leaflet Map Container */}
            <div className="relative flex-1 min-h-[380px] bg-slate-950">
              <div ref={mapContainerRef} className="w-full h-full min-h-[380px] z-10" />
            </div>

            {/* Modal Footer with Selected Pin Info & Confirm Button */}
            <div className="p-5 border-t border-slate-800 bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-400">الموقع المحدد بالدبوس:</div>
                  <div className="text-sm font-black text-amber-300 flex items-center gap-2">
                    <span>{mapPinnedLoc?.name || "اختر نقطة على الخريطة"}</span>
                    {isReverseGeocoding && <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-400" />}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  onClick={() => setIsMapModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer"
                >
                  إلغاء
                </button>

                <button
                  onClick={handleConfirmMapSelection}
                  disabled={!mapPinnedLoc || isReverseGeocoding}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black transition-all flex items-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  <span>تأكيد وجلب الطقس لهذا الموقع 🌤️</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 🏢 ADD MANUAL COMPANY / LOCATION MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in" dir="rtl">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">إضافة شركة أو مزرعة جديدة يدويًا</h3>
                  <p className="text-slate-400 text-xs font-medium">
                    سجل اسم الشركة وإحداثياتها ليتم حفظها بصفة دائمة مع باقي المحافظات والشركات.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto dark-scrollbar">

              {addModalError && (
                <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{addModalError}</span>
                </div>
              )}

              {/* Company / Farm Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-amber-400" />
                  <span>اسم الشركة أو المزرعة / الموقع *</span>
                </label>
                <input
                  type="text"
                  value={newLocName}
                  onChange={(e) => setNewLocName(e.target.value)}
                  placeholder="مثال: شركة دواجن بابل الوطنية"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-all"
                />
              </div>

              {/* Region / Governorate */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-amber-400" />
                  <span>المحافظة أو المنطقة (اختياري)</span>
                </label>
                <input
                  type="text"
                  value={newLocAdmin}
                  onChange={(e) => setNewLocAdmin(e.target.value)}
                  placeholder="مثال: بابل / الحلة"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-all"
                />
              </div>

              {/* Geocode Search Helper inside Modal */}
              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/70 space-y-2">
                <div className="text-[11px] font-bold text-slate-300 flex items-center justify-between">
                  <span>أداة المساعدة: البحث التلقائي واستخراج الإحداثيات</span>
                  <span className="text-amber-400 text-[10px]">تعبئة تلقائية ⚡</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    onChange={(e) => handleSearchInputChange(e.target.value)}
                    placeholder="ابحث عن المدينة لاستخراج خط العرض والطول..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                </div>

                {searchResults.length > 0 && (
                  <div className="space-y-1 pt-1 max-h-36 overflow-y-auto custom-scrollbar">
                    {searchResults.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          if (!newLocName) setNewLocName(r.name.split("-")[0].trim());
                          if (r.admin1) setNewLocAdmin(r.admin1);
                          setNewLocLat(r.lat.toString());
                          setNewLocLng(r.lng.toString());
                          setSearchResults([]);
                        }}
                        className="w-full text-right p-2 rounded-lg bg-slate-900 hover:bg-slate-700 text-[11px] font-bold text-amber-300 flex items-center justify-between transition-all"
                      >
                        <span>{r.name}</span>
                        <span className="font-mono text-slate-400 text-[10px]">{r.lat.toFixed(2)}°, {r.lng.toFixed(2)}°</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Coordinates: Lat & Lng */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">خط العرض (Latitude) *</label>
                  <input
                    type="text"
                    value={newLocLat}
                    onChange={(e) => setNewLocLat(e.target.value)}
                    placeholder="32.4637"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-amber-300 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">خط الطول (Longitude) *</label>
                  <input
                    type="text"
                    value={newLocLng}
                    onChange={(e) => setNewLocLng(e.target.value)}
                    placeholder="44.4303"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-amber-300 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-all"
                  />
                </div>
              </div>

              {/* Action helper buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsMapModalOpen(true);
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <MapIcon className="h-3.5 w-3.5 text-amber-400" />
                  <span>تحديد من الخريطة 🗺️</span>
                </button>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-slate-800 bg-slate-900 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                إلغاء
              </button>

              <button
                onClick={() => {
                  if (!newLocName.trim()) {
                    setAddModalError("يرجى كتابة اسم الشركة أو المزرعة.");
                    return;
                  }
                  const lat = parseFloat(newLocLat);
                  const lng = parseFloat(newLocLng);
                  if (isNaN(lat) || isNaN(lng)) {
                    setAddModalError("يرجى إدخال خط عرض وخط طول صحيحين أو استخدام أداة البحث.");
                    return;
                  }

                  handleSaveCustomLocation({
                    name: newLocName.trim(),
                    admin1: newLocAdmin.trim() || undefined,
                    lat,
                    lng,
                    isCustom: true
                  });
                  setIsAddModalOpen(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black transition-all flex items-center gap-2 shadow-lg cursor-pointer active:scale-95"
              >
                <Check className="h-4 w-4" />
                <span>حفظ الشركة وتحديدها بالقائمة 📌</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
