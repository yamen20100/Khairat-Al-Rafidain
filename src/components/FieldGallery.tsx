import React, { useState, useEffect, useRef, useCallback } from "react";
import { 
  Camera, 
  Calendar, 
  User, 
  Smartphone, 
  FileText, 
  Download, 
  X, 
  Filter, 
  Search, 
  Egg, 
  Bird, 
  Wheat, 
  ExternalLink, 
  Layers,
  ChevronLeft,
  ChevronRight,
  Info,
  Trash2,
  CheckSquare,
  Square,
  Check,
  AlertTriangle,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  Loader2,
  RefreshCw,
  Eye,
  ImageOff
} from "lucide-react";
import { CardSkeleton } from "./common/SkeletonLoader";
import { EmptyState } from "./common/EmptyState";
import { EggSortingData, DailyJointData, FeedInventoryData, WorkerSubmission } from "../types";
import { electronBridge } from "../lib/electronBridge";
import { getAllPoultryReportsFromDb, getAuthHeaders } from "../lib/db";
import { formatEggsToCartons } from "../types";

const CHICKEN_FALLBACK_URL = "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&q=80&w=400";

const CHICKEN_SVG_LOGO = "data:image/svg+xml;utf8," + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300" fill="none">
  <rect width="400" height="300" fill="#0F172A"/>
  <circle cx="200" cy="120" r="65" fill="#1E293B" stroke="#10B981" stroke-width="4"/>
  <path d="M190 85C185 85 180 88 178 92C172 90 165 94 165 100C165 102 166 104 167 105C162 108 158 113 158 120C158 132 168 142 180 142H210C222 142 232 132 232 120C232 112 227 105 220 102C220 101 220 100 220 99C220 91 213 85 205 85C202 85 199 86 197 88C195 86 192 85 190 85Z" fill="#10B981"/>
  <path d="M195 100C198 100 200 98 200 95C200 92 198 90 195 90C192 90 190 92 190 95C190 98 192 100 195 100Z" fill="#F59E0B"/>
  <path d="M210 110L222 115L210 120V110Z" fill="#F59E0B"/>
  <text x="200" y="225" text-anchor="middle" fill="#10B981" font-family="sans-serif" font-weight="bold" font-size="18">مشاريع الخيرات للدواجن 🐔</text>
  <text x="200" y="250" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="12">شعار الشركة المعلم الميداني</text>
</svg>
`);

interface FieldGalleryProps {
  eggSorting: EggSortingData;
  joint1: DailyJointData;
  joint2: DailyJointData;
  feedInv: FeedInventoryData;
}

interface GalleryItem {
  id: string;
  title: string;
  formType: "eggs" | "bird_movement" | "feed";
  formLabel: string;
  workerName: string;
  date: string;
  time: string;
  imageUrl: string;
  deviceInfo: string;
  notes: string;
  metaData: any;
}

export const FieldGallery: React.FC<FieldGalleryProps> = ({
  eggSorting,
  joint1,
  joint2,
  feedInv,
}) => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const itemsRef = useRef<GalleryItem[]>([]);
  itemsRef.current = items;

  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | "eggs" | "bird_movement" | "feed">("all");
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [systemDataPath, setSystemDataPath] = useState<string>("");

  // Lightbox Image Viewer Interactive States
  const [lightboxImgSrc, setLightboxImgSrc] = useState<string>("");
  const [lightboxZoom, setLightboxZoom] = useState<number>(1);
  const [lightboxRotation, setLightboxRotation] = useState<number>(0);
  const [lightboxLoading, setLightboxLoading] = useState<boolean>(true);
  const [lightboxError, setLightboxError] = useState<boolean>(false);

  // Selection & Deletion state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    open: boolean;
    itemIds: string[];
  } | null>(null);

  useEffect(() => {
    const fetchPath = async () => {
      try {
        const pathStr = await electronBridge.getPrimaryDataPath();
        setSystemDataPath(pathStr || "/app/applet/data");
      } catch (e) {
        setSystemDataPath("/app/applet/data");
      }
    };
    fetchPath();
  }, []);

  // Sync selected item with lightbox viewer state
  useEffect(() => {
    if (selectedItem) {
      setLightboxImgSrc(selectedItem.imageUrl);
      setLightboxZoom(1);
      setLightboxRotation(0);
      setLightboxLoading(true);
      setLightboxError(false);
    }
  }, [selectedItem]);

  const handleOpenDataFolder = async () => {
    try {
      await electronBridge.openDataFolder();
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenMediaFolder = async () => {
    try {
      await electronBridge.openMediaFolder();
    } catch (e) {
      console.error(e);
    }
  };

  // Dynamic fetch and merge items
  const normalizeImageUrl = (url: string): string => {
    if (!url) return "";
    let clean = url.trim();
    if (clean.includes("\\")) {
      clean = clean.replace(/\\/g, "/");
    }
    if (clean.startsWith("data:") || clean.startsWith("blob:") || clean.startsWith("http://") || clean.startsWith("https://")) {
      return clean;
    }
    if (clean.startsWith("media://")) {
      clean = `/uploads/${clean.replace("media://", "")}`;
    }
    // Clean Windows/system disk path prefix if embedded
    if (clean.includes("/uploads/")) {
      clean = "/uploads/" + clean.split("/uploads/").pop();
    } else if (clean.includes("/khairat_management_media/")) {
      clean = "/khairat_management_media/" + clean.split("/khairat_management_media/").pop();
    } else if (!clean.startsWith("/")) {
      clean = `/${clean}`;
    }

    // In Electron direct file protocol mode, prefix relative paths with localhost server
    if (typeof window !== "undefined" && window.location.protocol === "file:") {
      clean = `http://127.0.0.1:3000${clean}`;
    }
    // <img> cannot attach x-session-token, so pass the existing short-lived
    // session token as a query parameter; the server validates it identically.
    try {
      const token = localStorage.getItem("kf_session_token");
      if (token && (clean.startsWith("/") || clean.startsWith("http://127.0.0.1:3000") || clean.startsWith("http://localhost:3000"))) {
        clean += `${clean.includes("?") ? "&" : "?"}sessionToken=${encodeURIComponent(token)}`;
      }
    } catch {}
    return clean;
  };

  // Deep comparison to prevent identical updates and UI flicker
  const areGalleryItemsEqual = (prevList: GalleryItem[], nextList: GalleryItem[]): boolean => {
    if (prevList.length !== nextList.length) return false;
    for (let i = 0; i < prevList.length; i++) {
      const a = prevList[i];
      const b = nextList[i];
      if (
        a.id !== b.id ||
        a.imageUrl !== b.imageUrl ||
        a.date !== b.date ||
        a.time !== b.time ||
        a.workerName !== b.workerName ||
        a.notes !== b.notes ||
        a.formType !== b.formType ||
        a.title !== b.title
      ) {
        return false;
      }
    }
    return true;
  };

  const isFetchingRef = useRef(false);

  const loadGallery = useCallback(async (showSkeleton: boolean = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (showSkeleton && itemsRef.current.length === 0) {
      setLoading(true);
    }
    setIsRefreshing(true);

    try {
      const loadedItems: GalleryItem[] = [];

      // Load set of soft-deleted active or database item IDs stored locally
      const deletedStored: string[] = JSON.parse(
        localStorage.getItem("khairat_deleted_gallery_ids") || "[]"
      );
      const deletedSet = new Set(deletedStored);

      // Helper to process a submission record
      const processSubmission = (sub: WorkerSubmission) => {
        let parsedVal: any = {};
        try {
          parsedVal = typeof sub.value === "string" ? JSON.parse(sub.value) : (sub.value || {});
        } catch (e) {
          // ignore
        }

        const rawImgUrl = sub.media_path || parsedVal.imageUrl || CHICKEN_SVG_LOGO;
        if (!rawImgUrl) return;

        const imgUrl = normalizeImageUrl(rawImgUrl);
        const itemId = `db_${sub.id}`;
        if (deletedSet.has(itemId)) return;

        const dateParts = sub.submission_date ? sub.submission_date.split("T") : ["", ""];
        const dateStr = parsedVal.date || dateParts[0] || "اليوم";
        
        let timeStr = "غير محدد";
        if (parsedVal.submittedAt) {
          timeStr = parsedVal.submittedAt.split(" - ")[0];
        } else if (dateParts[1]) {
          timeStr = dateParts[1].substring(0, 5);
        }

        let formType: "eggs" | "bird_movement" | "feed" = "eggs";
        let formLabel = "تقرير ميداني معتمد";
        const rawFormType = String(sub.form_type || "").toLowerCase();

        if (rawFormType === "eggs" || rawFormType.includes("egg")) {
          formType = "eggs";
          formLabel = "فرز وتعبئة البيض اليومي";
        } else if (rawFormType === "bird_movement" || rawFormType.includes("joint") || rawFormType.includes("hall")) {
          formType = "bird_movement";
          formLabel = `التقرير المشترك - قاعة ${sub.flock_id || 1}`;
        } else if (rawFormType === "feed" || rawFormType.includes("feed")) {
          formType = "feed";
          formLabel = "سجل مخزن وصوامع الأعلاف";
        }

        if (!loadedItems.some(it => it.id === itemId || it.imageUrl === imgUrl)) {
          loadedItems.push({
            id: itemId,
            title: formLabel,
            formType,
            formLabel,
            workerName: sub.worker_name || parsedVal.workerName || "عامل ميداني",
            date: dateStr,
            time: timeStr,
            imageUrl: imgUrl,
            deviceInfo: parsedVal.deviceInfo || "متصفح ويب معتمد 📱",
            notes: parsedVal.notes || "لا توجد ملاحظات مرفقة.",
            metaData: parsedVal
          });
        }
      };

      // 1. Process database submissions from electronBridge
      try {
        const dbSubmissions = await electronBridge.getSubmissions();
        if (Array.isArray(dbSubmissions)) {
          dbSubmissions.forEach(processSubmission);
        }
      } catch (e) {}

      // 1.1 Direct fetch from /api/submissions and /api/db/get/submissions for LAN / Server sync
      try {
        const [resApi, resDb] = await Promise.allSettled([
          fetch("/api/submissions", { headers: getAuthHeaders() }),
          fetch("/api/db/get/submissions", { headers: getAuthHeaders() })
        ]);
        if (resApi.status === "fulfilled" && resApi.value.ok) {
          const data = await resApi.value.json();
          const list = data.submissions || data.value;
          if (Array.isArray(list)) {
            list.forEach(processSubmission);
          }
        }
        if (resDb.status === "fulfilled" && resDb.value.ok) {
          const data = await resDb.value.json();
          if (data && data.success && Array.isArray(data.value)) {
            data.value.forEach(processSubmission);
          }
        }
      } catch (e) {}

      // 1.2 Fetch remote Firestore reports if available
      try {
        const firestoreReports = await getAllPoultryReportsFromDb();
        if (Array.isArray(firestoreReports)) {
          firestoreReports.forEach((rep: any) => {
            if (rep && rep.imageUrl) {
              const repId = `fs_${rep.id || rep.date}`;
              if (!deletedSet.has(repId)) {
                const imgUrl = normalizeImageUrl(rep.imageUrl);
                if (!loadedItems.some(it => it.imageUrl === imgUrl)) {
                  let formType: "eggs" | "bird_movement" | "feed" = "eggs";
                  let formLabel = "تقرير سحابي";
                  if (rep.id?.includes("egg")) { formType = "eggs"; formLabel = "فرز وتعبئة البيض اليومي"; }
                  else if (rep.id?.includes("joint") || rep.farmId) { formType = "bird_movement"; formLabel = `التقرير المشترك - قاعة ${rep.farmId || 1}`; }
                  else if (rep.id?.includes("feed")) { formType = "feed"; formLabel = "سجل مخزن وصوامع الأعلاف"; }

                  loadedItems.push({
                    id: repId,
                    title: formLabel,
                    formType,
                    formLabel,
                    workerName: rep.workerName || "مسؤول النظام المعتمد",
                    date: rep.date || "اليوم",
                    time: rep.submittedAt ? rep.submittedAt.split(" - ")[0] : "مسجل",
                    imageUrl: imgUrl,
                    deviceInfo: rep.deviceInfo || "مزامنة سحابية ☁️",
                    notes: rep.notes || "لا توجد ملاحظات مسجلة.",
                    metaData: rep
                  });
                }
              }
            }
          });
        }
      } catch (e) {}

      // 2. Scan LocalStorage backup keys for reports with photos
      if (typeof window !== "undefined") {
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith("kf_egg_sorting_") || key.startsWith("kf_joint_") || key.startsWith("kf_feed_inv_") || key.startsWith("kf_daily_report_") || key.startsWith("daily_report_"))) {
              const rawData = localStorage.getItem(key);
              if (rawData) {
                try {
                  const model = JSON.parse(rawData);
                  if (model && model.imageUrl) {
                    const localId = `local_${key}`;
                    const imgUrl = normalizeImageUrl(model.imageUrl);
                    if (!deletedSet.has(localId) && !loadedItems.some(item => item.imageUrl === imgUrl)) {
                      let formType: "eggs" | "bird_movement" | "feed" = "eggs";
                      let label = "عينة توثيق ميداني";
                      if (key.includes("egg")) { formType = "eggs"; label = "عينة فرز البيض اليومية"; }
                      else if (key.includes("joint")) { formType = "bird_movement"; label = `توثيق حركة الدجاج - القاعة ${key.includes("1") ? "1" : "2"}`; }
                      else if (key.includes("feed")) { formType = "feed"; label = "سجل إنتاج ومخازن الأعلاف"; }

                      const timeStr = model.submittedAt ? model.submittedAt.split(" - ")[0] : "اليوم";
                      loadedItems.push({
                        id: localId,
                        title: label,
                        formType,
                        formLabel: label,
                        workerName: model.workerName || "عامل ميداني معتمد",
                        date: model.date || "اليوم",
                        time: timeStr,
                        imageUrl: imgUrl,
                        deviceInfo: model.deviceInfo || "جهاز محمول 📱",
                        notes: model.notes || "لا توجد ملاحظات مسجلة.",
                        metaData: model
                      });
                    }
                  }
                } catch (e) {}
              }
            }
          }
        } catch (e) {}
      }

      // 3. Add current active in-memory models if they have photos and aren't duplicated
      const addActiveIfMissing = (
        model: any, 
        formType: "eggs" | "bird_movement" | "feed", 
        label: string
      ) => {
        if (model && model.imageUrl) {
          const activeId = `active_${formType}_${model.date || "today"}`;
          if (deletedSet.has(activeId)) return;

          const imgUrl = normalizeImageUrl(model.imageUrl);
          const isDuplicate = loadedItems.some(item => item.imageUrl === imgUrl);
          if (!isDuplicate) {
            const timeStr = model.submittedAt ? model.submittedAt.split(" - ")[0] : "اليوم";
            loadedItems.push({
              id: activeId,
              title: label,
              formType,
              formLabel: label,
              workerName: model.workerName || "مسؤول معتمد",
              date: model.date || "اليوم",
              time: timeStr,
              imageUrl: imgUrl,
              deviceInfo: model.deviceInfo || "جهاز معتمد 💻",
              notes: model.notes || "لا توجد ملاحظات مسجلة.",
              metaData: model
            });
          }
        }
      };

      addActiveIfMissing(eggSorting, "eggs", "عينة فرز البيض اليومية");
      addActiveIfMissing(joint1, "bird_movement", "توثيق حركة الدجاج - القاعة 1");
      addActiveIfMissing(joint2, "bird_movement", "توثيق حركة الدجاج - القاعة 2");
      addActiveIfMissing(feedInv, "feed", "سجل إنتاج ومخازن الأعلاف");

      // Sort by date and time descending
      loadedItems.sort((a, b) => {
        const dateA = a.date + " " + a.time;
        const dateB = b.date + " " + b.time;
        return dateB.localeCompare(dateA);
      });

      // ONLY trigger state update if contents or length actually changed
      if (!areGalleryItemsEqual(itemsRef.current, loadedItems)) {
        setItems(loadedItems);
      }
    } catch (err) {
      console.error("Error loading gallery items:", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      isFetchingRef.current = false;
    }
  }, [eggSorting, joint1, joint2, feedInv]);

  // Track specific image URL / timestamp signature instead of entire prop object references
  const propsImagesSignature = [
    eggSorting?.imageUrl || "",
    eggSorting?.date || "",
    joint1?.imageUrl || "",
    joint1?.date || "",
    joint2?.imageUrl || "",
    joint2?.date || "",
    feedInv?.imageUrl || ""
  ].join("::");

  useEffect(() => {
    loadGallery(itemsRef.current.length === 0);
  }, [propsImagesSignature, loadGallery]);

  // Sync event listener with debounce for master reset, worker alerts, broadcast channels
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    
    const debouncedGallerySync = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        loadGallery(false);
      }, 500);
    };

    window.addEventListener("storage", debouncedGallerySync);
    window.addEventListener("kf_gallery_reset", debouncedGallerySync);
    window.addEventListener("kf_worker_alert", debouncedGallerySync);
    window.addEventListener("kf_data_updated", debouncedGallerySync);

    // Fallback sync every 60 seconds (calm, stable, no rapid jitter)
    const galleryPollInterval = setInterval(() => {
      loadGallery(false);
    }, 60000);

    let reportsChannel: BroadcastChannel | null = null;
    try {
      reportsChannel = new BroadcastChannel("kf_reports_channel");
      reportsChannel.onmessage = (event) => {
        if (event.data?.type === "WORKER_SUBMISSION" || event.data?.type === "GALLERY_SYNC") {
          debouncedGallerySync();
        }
      };
    } catch (e) {}

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      clearInterval(galleryPollInterval);
      window.removeEventListener("storage", debouncedGallerySync);
      window.removeEventListener("kf_gallery_reset", debouncedGallerySync);
      window.removeEventListener("kf_worker_alert", debouncedGallerySync);
      window.removeEventListener("kf_data_updated", debouncedGallerySync);
      if (reportsChannel) reportsChannel.close();
    };
  }, [loadGallery]);

  // Filters logic
  const filteredItems = items.filter(item => {
    const matchesSearch = 
      item.workerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.notes.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.date.includes(searchTerm) ||
      item.formLabel.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = selectedType === "all" || item.formType === selectedType;

    return matchesSearch && matchesType;
  });

  const getFormTypeStyle = (type: "eggs" | "bird_movement" | "feed") => {
    switch (type) {
      case "eggs":
        return {
          bg: "bg-emerald-50 text-emerald-800 border-emerald-100",
          icon: Egg,
          iconColor: "text-emerald-500",
          accent: "emerald"
        };
      case "bird_movement":
        return {
          bg: "bg-amber-50 text-amber-800 border-amber-100",
          icon: Bird,
          iconColor: "text-amber-500",
          accent: "amber"
        };
      case "feed":
        return {
          bg: "bg-sky-50 text-sky-800 border-sky-100",
          icon: Wheat,
          iconColor: "text-sky-500",
          accent: "sky"
        };
    }
  };

  // Download handler supporting Blob and Data URL
  const handleDownload = async (url: string, filename: string) => {
    try {
      if (url.startsWith("data:") || url.startsWith("blob:")) {
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
    } catch (e) {
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Selection handlers
  const toggleSelectItem = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredItems.length && filteredItems.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredItems.map((item) => item.id));
    }
  };

  const confirmDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    setDeleteConfirmModal({
      open: true,
      itemIds: [...selectedIds],
    });
  };

  const confirmDeleteSingle = (item: GalleryItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDeleteConfirmModal({
      open: true,
      itemIds: [item.id],
    });
  };

  const executeDelete = async (itemIds: string[]) => {
    setIsDeleting(true);
    try {
      const dbSubIds: (number | string)[] = [];

      itemIds.forEach((id) => {
        if (id.startsWith("db_")) {
          const dbId = id.replace("db_", "");
          dbSubIds.push(dbId);
        }
      });

      if (dbSubIds.length > 0) {
        if (electronBridge.deleteSubmissions) {
          await electronBridge.deleteSubmissions(dbSubIds);
        } else if (electronBridge.deleteSubmission) {
          for (const subId of dbSubIds) {
            await electronBridge.deleteSubmission(subId);
          }
        }
      }

      // Persist all deleted IDs in localStorage
      const existingDeleted: string[] = JSON.parse(
        localStorage.getItem("khairat_deleted_gallery_ids") || "[]"
      );
      const updatedDeleted = Array.from(new Set([...existingDeleted, ...itemIds]));
      localStorage.setItem("khairat_deleted_gallery_ids", JSON.stringify(updatedDeleted));

      // Close lightbox if deleted item was open
      if (selectedItem && itemIds.includes(selectedItem.id)) {
        setSelectedItem(null);
      }

      // Clear from selectedIds
      setSelectedIds((prev) => prev.filter((id) => !itemIds.includes(id)));

      // Reload gallery list
      await loadGallery();
    } catch (err) {
      console.error("Error deleting gallery items:", err);
    } finally {
      setIsDeleting(false);
      setDeleteConfirmModal(null);
    }
  };

  return (
    <div className="space-y-3.5 animate-fade-in text-right">
      
      {/* Sticky Top Control Header Area (Header + Selection Toolbar + Filter & Search Bar) */}
      <div className="sticky top-2 sm:top-3 z-40 space-y-2 bg-white/20 dark:bg-slate-950/25 backdrop-blur-xl p-2 -mx-1 rounded-2xl transition-all duration-300 shadow-lg border border-amber-500/30 ring-1 ring-amber-500/20">
        
        {/* Header card */}
        <div className="bg-slate-900/40 dark:bg-slate-900/50 backdrop-blur-xl border-b-2 border-amber-500 border-t border-x border-slate-700/20 rounded-xl p-3 md:p-4 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-600/10 rounded-full -ml-20 -mb-20 blur-3xl pointer-events-none" />
          
          <div className="space-y-0.5 z-10 text-center md:text-right">
            <div className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full text-[11px] font-black backdrop-blur-md">
              <Camera className="h-3.5 w-3.5" />
              <span>توثيق وبحث ميداني فوري</span>
            </div>
            <h2 className="text-lg md:text-xl font-black tracking-tight drop-shadow-xs">
              معرض الصور والتوثيقات الميدانية الواردة 📸
            </h2>
          </div>

          {/* Action Header Buttons: Refresh & Select/Delete Mode */}
          <div className="flex items-center gap-2 flex-wrap z-10 shrink-0">
            <button 
              onClick={() => loadGallery(false)}
              disabled={isRefreshing}
              className="bg-white/20 hover:bg-white/30 active:scale-95 transition-all text-white border border-white/20 rounded-lg px-3 py-1.5 text-xs font-bold shrink-0 flex items-center gap-1.5 cursor-pointer shadow-xs backdrop-blur-md"
              title="تحديث قائمة الصور يدوياً"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-amber-300" : ""}`} />
              <span>{isRefreshing ? "جاري التحديث..." : "تحديث المعرض 🔄"}</span>
            </button>

            <button 
              onClick={() => {
                setSelectionMode(!selectionMode);
                if (selectionMode) setSelectedIds([]);
              }}
              className={`active:scale-95 transition-all rounded-lg px-3 py-1.5 text-xs font-black shrink-0 flex items-center gap-1.5 cursor-pointer shadow-sm backdrop-blur-md ${
                selectionMode
                  ? "bg-amber-400 hover:bg-amber-300 text-slate-950 border border-amber-300 ring-2 ring-amber-400/50"
                  : "bg-white/20 hover:bg-white/30 text-white border border-white/20"
              }`}
            >
              {selectionMode ? (
                <>
                  <X className="h-3.5 w-3.5 text-slate-950" />
                  <span>إلغاء التحديد ✖</span>
                </>
              ) : (
                <>
                  <CheckSquare className="h-3.5 w-3.5 text-amber-400" />
                  <span>تحديد وحذف الصور 🎯</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Selection Action Toolbar Bar */}
        {selectionMode && (
          <div className="bg-slate-900/40 dark:bg-slate-900/50 backdrop-blur-xl border border-amber-500/40 rounded-xl p-2.5 md:p-3 text-white shadow-sm flex flex-col sm:flex-row items-center justify-between gap-2.5 animate-fade-in text-right">
            <div className="flex items-center gap-2">
              <div className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-full text-[11px] font-black flex items-center gap-1 backdrop-blur-md">
                <CheckSquare className="h-3.5 w-3.5 text-amber-400" />
                <span>وضع التحديد مفعّل</span>
              </div>
              <span className="text-xs font-bold text-slate-300">
                تم تحديد <strong className="text-amber-400 font-extrabold text-xs px-0.5">{selectedIds.length}</strong> من أصل {filteredItems.length} صورة
              </span>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto justify-end">
              <button
                onClick={toggleSelectAll}
                className="bg-white/20 hover:bg-white/30 text-white border border-white/20 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer backdrop-blur-md"
              >
                <CheckSquare className="h-3.5 w-3.5 text-amber-400" />
                <span>
                  {selectedIds.length === filteredItems.length && filteredItems.length > 0
                    ? "إلغاء تحديد الكل"
                    : "تحديد الكل"}
                </span>
              </button>

              {selectedIds.length > 0 && (
                <button
                  onClick={confirmDeleteSelected}
                  disabled={isDeleting}
                  className="bg-red-600/90 hover:bg-red-600 active:scale-95 text-white font-extrabold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-md border border-red-500 cursor-pointer animate-bounce backdrop-blur-md"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>حذف المحددة ({selectedIds.length}) 🗑️</span>
                </button>
              )}

              <button
                onClick={() => {
                  setSelectionMode(false);
                  setSelectedIds([]);
                }}
                className="bg-slate-800/60 hover:bg-slate-700/60 text-slate-200 font-bold text-xs px-3 py-2 rounded-xl transition-all cursor-pointer backdrop-blur-md"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="bg-white/30 dark:bg-slate-900/30 backdrop-blur-xl rounded-3xl border border-slate-200/50 dark:border-slate-800/50 p-4 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-4">
          
          {/* Left: Tab selectors */}
          <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto">
            {[
              { id: "all", label: "الكل 📋" },
              { id: "eggs", label: "فرز البيض 🥚" },
              { id: "bird_movement", label: "التقرير المشترك 🐔" },
              { id: "feed", label: "مستودع الأعلاف 🌾" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedType(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer backdrop-blur-md ${
                  selectedType === tab.id
                    ? "bg-slate-900/80 dark:bg-slate-950/80 text-white shadow-md border border-slate-700/50"
                    : "bg-white/40 dark:bg-slate-800/30 hover:bg-white/70 dark:hover:bg-slate-800/50 text-slate-800 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700/40"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Right: Search box */}
          <div className="relative w-full lg:max-w-md">
            <Search className="h-4.5 w-4.5 text-slate-400 absolute top-3 right-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث باسم العامل، الملاحظات، التاريخ..."
              className="w-full bg-white/40 dark:bg-slate-800/40 backdrop-blur-md border border-slate-200/60 dark:border-slate-700/50 rounded-2xl pr-10 pl-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 focus:bg-white/70 dark:focus:bg-slate-800/70 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all text-right placeholder:text-slate-500"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm("")}
                className="absolute top-2.5 left-3 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Gallery Grid */}
      {loading ? (
        <div className="space-y-4">
          <div className="text-center py-2">
            <span className="text-xs font-bold text-slate-400 animate-pulse">جاري قراءة وتجميع التوثيقات الميدانية والصور المرفقة...</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="لا توجد وسائط أو توثيقات متوفرة"
          description={
            searchTerm || selectedType !== "all" 
              ? `لم نجد أي صور أو ملفات تطابق البحث "${searchTerm}" أو الفئة المختارة.`
              : "بمجرد قيام الكوادر الميدانية برفع صور التقرير اليومي، ستظهر هنا تلقائياً مع كافة البيانات والوقت."
          }
          icon={Camera}
          helperTip="يمكنك دائمًا تغيير الفئة المختارة أو إعادة تعيين كلمة البحث للمعاينة السريعة."
          primaryAction={
            searchTerm || selectedType !== "all"
              ? {
                  label: "إعادة تعيين الفلاتر والبحث 🔄",
                  onClick: () => {
                    setSearchTerm("");
                    setSelectedType("all");
                  },
                  icon: RotateCcw,
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredItems.map((item) => {
            const style = getFormTypeStyle(item.formType);
            const Icon = style.icon;
            const isSelected = selectedIds.includes(item.id);
            
            // Check if file is PDF or image
            const isPdf = item.imageUrl.toLowerCase().endsWith(".pdf") || item.imageUrl.startsWith("data:application/pdf");
            const isExcel = item.imageUrl.toLowerCase().endsWith(".xlsx") || item.imageUrl.toLowerCase().endsWith(".xls");
            const isDoc = isPdf || isExcel;

            return (
              <div
                key={item.id}
                onClick={(e) => {
                  if (selectionMode) {
                    toggleSelectItem(item.id, e);
                  } else {
                    setSelectedItem(item);
                  }
                }}
                className={`group bg-white rounded-3xl border overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer relative ${
                  isSelected
                    ? "border-amber-500 ring-2 ring-amber-500/50 bg-amber-50/20"
                    : "border-slate-100 hover:border-amber-200/60"
                }`}
              >
                
                {/* Image / Thumbnail Container */}
                <div className="relative h-44 bg-slate-950 flex items-center justify-center overflow-hidden">
                  
                  {/* Selection Checkbox or Direct Delete Button */}
                  {selectionMode ? (
                    <button
                      onClick={(e) => toggleSelectItem(item.id, e)}
                      className={`absolute top-3 left-3 z-10 p-2 rounded-xl transition-all shadow-md flex items-center justify-center cursor-pointer ${
                        isSelected
                          ? "bg-amber-500 text-slate-950 font-black ring-2 ring-white scale-105"
                          : "bg-slate-950/70 hover:bg-slate-950 text-white border border-white/20"
                      }`}
                      title={isSelected ? "إلغاء تحديد هذه الصورة" : "تحديد هذه الصورة"}
                    >
                      {isSelected ? <Check className="h-4 w-4 stroke-[3]" /> : <Square className="h-4 w-4 opacity-70" />}
                    </button>
                  ) : (
                    <button
                      onClick={(e) => confirmDeleteSingle(item, e)}
                      className="absolute top-3 left-3 z-10 bg-slate-950/70 hover:bg-red-600 text-white p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md border border-white/20 hover:border-red-400 cursor-pointer"
                      title="حذف هذه الصورة"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {isDoc ? (
                    <div className="w-full h-full bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col items-center justify-center p-4 text-center space-y-2">
                      <FileText className={`h-12 w-12 ${style.iconColor}`} />
                      <span className="text-white text-[10px] font-black line-clamp-2 px-3">
                        {item.imageUrl.split("/").pop() || "مستند مرفق"}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                        isSelected ? "brightness-95" : ""
                      }`}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (target.src !== CHICKEN_FALLBACK_URL) {
                          target.src = CHICKEN_FALLBACK_URL;
                        } else {
                          target.src = CHICKEN_SVG_LOGO;
                        }
                      }}
                    />
                  )}
                  
                  {/* Badge for Form Type */}
                  <span className={`absolute top-3 right-3 text-[10px] font-black px-3 py-1 rounded-full border shadow-sm ${style.bg}`}>
                    {item.formLabel}
                  </span>

                  {/* Device Badge (Tiny) */}
                  <span className="absolute bottom-3 right-3 text-[9px] bg-slate-950/80 text-slate-200 px-2 py-0.5 rounded-md font-bold backdrop-blur-xs flex items-center gap-1">
                    <Smartphone className="h-3 w-3 text-amber-400" />
                    <span>{item.deviceInfo.split(" ")[0]}</span>
                  </span>

                  {/* Hover visual cue */}
                  {!selectionMode && (
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <span className="bg-white text-slate-950 text-xs font-black px-4 py-2 rounded-xl shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                        تفاصيل المعاينة 🔍
                      </span>
                    </div>
                  )}
                </div>

                {/* Details Container */}
                <div className="p-4.5 space-y-3.5 text-right flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="font-mono flex items-center gap-1">
                        <span>{item.time}</span>
                      </span>
                      <span className="font-bold flex items-center gap-1">
                        <span>{item.date}</span>
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      </span>
                    </div>

                    <h4 className="font-black text-slate-800 text-xs line-clamp-1 group-hover:text-amber-600 transition-colors">
                      {item.title}
                    </h4>
                    
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed min-h-[32px]">
                      {item.notes}
                    </p>
                  </div>

                  {/* Author line */}
                  <div className="border-t border-slate-50 pt-2.5 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">اسم المسؤول</span>
                    <span className="text-[10px] font-black text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
                      <User className="h-3 w-3 text-slate-500" />
                      <span>{item.workerName}</span>
                    </span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox / Detail Modal */}
      {selectedItem && (
        <div 
          className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 text-right animate-fade-in" 
          role="dialog" 
          aria-modal="true" 
          aria-labelledby="gallery-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedItem(null);
          }}
        >
          <div className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col lg:flex-row relative border border-slate-200">
            
            {/* Close Button */}
            <button
              onClick={() => setSelectedItem(null)}
              aria-label="إغلاق معاينة التوثيق الميداني"
              className="absolute top-4 right-4 bg-slate-900/80 hover:bg-slate-950 text-white p-2.5 rounded-full z-20 transition-all shadow-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Left/Main Side: Large Image Preview */}
            <div className="w-full lg:w-3/5 bg-slate-950 flex flex-col justify-between p-4 relative min-h-[350px] lg:min-h-0 select-none overflow-hidden">
              
              {/* Interactive Toolbar for Image View */}
              <div className="flex items-center justify-between z-10 bg-slate-900/70 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-white/10 text-white text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-300 font-mono">
                    {Math.round(lightboxZoom * 100)}%
                  </span>
                  {lightboxRotation !== 0 && (
                    <span className="text-[10px] text-amber-400 font-mono mr-1">
                      {lightboxRotation}°
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setLightboxZoom(prev => Math.min(3, +(prev + 0.25).toFixed(2)))}
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition-colors cursor-pointer"
                    title="تكبير الصورة (+)"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxZoom(prev => Math.max(0.5, +(prev - 0.25).toFixed(2)))}
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition-colors cursor-pointer"
                    title="تصغير الصورة (-)"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { setLightboxZoom(1); setLightboxRotation(0); }}
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition-colors cursor-pointer"
                    title="إعادة ضبط الأبعاد الافتراضية"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxRotation(prev => (prev + 90) % 360)}
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition-colors cursor-pointer"
                    title="تدوير 90 درجة"
                  >
                    <RotateCw className="h-4 w-4" />
                  </button>
                  <a
                    href={lightboxImgSrc || selectedItem.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition-colors cursor-pointer inline-flex items-center"
                    title="فتح الصورة في نافذة مستقلة"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>

              {/* Main Image Display Area */}
              <div className="flex-1 flex items-center justify-center my-3 relative overflow-hidden min-h-[260px]">
                {lightboxLoading && !lightboxError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 z-10 gap-2">
                    <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
                    <span className="text-white text-xs font-bold">جاري تحميل المعاينة الميدانية...</span>
                  </div>
                )}

                {lightboxError ? (
                  <div className="text-center p-6 space-y-3 bg-slate-900/90 border border-slate-800 rounded-2xl max-w-sm mx-auto">
                    <ImageOff className="h-12 w-12 text-amber-400 mx-auto opacity-80" />
                    <h5 className="text-white text-xs font-black">تعذر تحميل ملف الصورة الأصلي مباشرة</h5>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      قد يكون مسار الملف تم تعديله أو حفظه محلياً على جهاز آخر. يمكنك محاولة التبديل أو التنزيل.
                    </p>
                    <div className="flex justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setLightboxLoading(true);
                          setLightboxError(false);
                          if (lightboxImgSrc.includes("/khairat_management_media/")) {
                            setLightboxImgSrc(lightboxImgSrc.replace("/khairat_management_media/", "/uploads/"));
                          } else if (lightboxImgSrc.includes("/uploads/")) {
                            setLightboxImgSrc(lightboxImgSrc.replace("/uploads/", "/khairat_management_media/"));
                          } else {
                            setLightboxImgSrc(CHICKEN_FALLBACK_URL);
                          }
                        }}
                        className="bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black px-3.5 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>إعادة محاولة التحميل</span>
                      </button>
                    </div>
                  </div>
                ) : selectedItem.imageUrl.toLowerCase().endsWith(".pdf") || selectedItem.imageUrl.startsWith("data:application/pdf") ? (
                  <div className="text-center p-8 space-y-4">
                    <FileText className="h-24 w-24 text-amber-500 mx-auto animate-pulse" />
                    <h5 className="text-white text-sm font-black">مستند PDF مرفق</h5>
                    <p className="text-slate-400 text-xs">يمكنك فتح المستند مباشرة في لسان جديد أو تنزيله.</p>
                    <div className="flex justify-center gap-3">
                      <a
                        href={selectedItem.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs px-5 py-2.5 rounded-xl transition-all inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="h-4 w-4" />
                        <span>فتح المستند 🔗</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center overflow-auto p-2">
                    <img
                      src={lightboxImgSrc || selectedItem.imageUrl}
                      alt={selectedItem.title}
                      referrerPolicy="no-referrer"
                      style={{
                        transform: `scale(${lightboxZoom}) rotate(${lightboxRotation}deg)`,
                        transformOrigin: "center center",
                        transition: "transform 0.2s cubic-bezier(0.2, 0, 0, 1)"
                      }}
                      className="max-w-full max-h-[50vh] lg:max-h-[70vh] object-contain rounded-xl shadow-2xl"
                      onLoad={() => {
                        setLightboxLoading(false);
                        setLightboxError(false);
                      }}
                      onError={(e) => {
                        setLightboxLoading(false);
                        const currentSrc = (e.target as HTMLImageElement).src || "";
                        if (currentSrc.includes("/khairat_management_media/")) {
                          setLightboxImgSrc(currentSrc.replace("/khairat_management_media/", "/uploads/"));
                        } else if (currentSrc.includes("/uploads/")) {
                          setLightboxImgSrc(currentSrc.replace("/uploads/", "/khairat_management_media/"));
                        } else {
                          setLightboxError(true);
                        }
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Media actions */}
              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-white/60 gap-2">
                <span className="text-[10px] font-mono select-all truncate max-w-[180px]">
                  {(lightboxImgSrc || selectedItem.imageUrl).substring(0, 50)}...
                </span>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => confirmDeleteSingle(selectedItem)}
                    className="bg-red-500/20 hover:bg-red-600 text-red-200 hover:text-white border border-red-500/30 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    title="حذف هذا التوثيق نهائياً"
                  >
                    <Trash2 className="h-4 w-4 text-red-400 group-hover:text-white" />
                    <span>حذف التوثيق 🗑️</span>
                  </button>

                  <button
                    onClick={() => handleDownload(lightboxImgSrc || selectedItem.imageUrl, `khairat_file_${selectedItem.date}.png`)}
                    className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-amber-400" />
                    <span>تنزيل الملف</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Side: Informative Panel */}
            <div className="w-full lg:w-2/5 p-6 md:p-8 space-y-6 overflow-y-auto max-h-[85vh] lg:max-h-[90vh]">
              
              {/* Heading */}
              <div className="space-y-2 border-b border-slate-100 pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-black">
                    {selectedItem.formLabel}
                  </span>
                  
                  {/* Status Indicator */}
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" title="توثيق معتمد ونشط" />
                </div>
                <h3 className="text-xl font-black text-slate-900 leading-tight">
                  {selectedItem.title}
                </h3>
                <span className="text-[11px] text-slate-400 block font-mono">
                  معرّف التوثيق الميداني: {selectedItem.id}
                </span>
              </div>

              {/* Metadata Details List */}
              <div className="space-y-4">
                
                {/* 1. Worker */}
                <div className="bg-slate-50/70 rounded-2xl p-4 flex items-center justify-between border border-slate-100">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block font-semibold">المسؤول الفني القائم بالرفع</span>
                    <span className="text-xs font-black text-slate-800">{selectedItem.workerName}</span>
                  </div>
                  <div className="bg-slate-100 p-2.5 rounded-xl text-slate-600">
                    <User className="h-5 w-5" />
                  </div>
                </div>

                {/* 2. Date and Time */}
                <div className="bg-slate-50/70 rounded-2xl p-4 flex items-center justify-between border border-slate-100">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block font-semibold">تاريخ ووقت الإرسال الدقيق</span>
                    <span className="text-xs font-bold text-slate-800">{selectedItem.date} | {selectedItem.time}</span>
                  </div>
                  <div className="bg-slate-100 p-2.5 rounded-xl text-slate-600">
                    <Calendar className="h-5 w-5" />
                  </div>
                </div>

                {/* 3. Device info - CRITICAL REQUIREMENT */}
                <div className="bg-amber-50/40 rounded-2xl p-4 flex items-center justify-between border border-amber-100/60">
                  <div className="text-right">
                    <span className="text-[10px] text-amber-800 block font-black">نوع الهاتف / مواصفات جهاز الرفع</span>
                    <span className="text-xs font-extrabold text-slate-800">{selectedItem.deviceInfo}</span>
                  </div>
                  <div className="bg-amber-100/60 p-2.5 rounded-xl text-amber-700">
                    <Smartphone className="h-5 w-5 animate-bounce-subtle" />
                  </div>
                </div>

              </div>

              {/* Worker Notes Section */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-2">
                <h5 className="font-extrabold text-slate-800 text-xs flex items-center gap-1.5 border-r-3 border-amber-500 pr-2">
                  <span>ملاحظات وإيضاحات المسؤول المرفقة</span>
                </h5>
                <p className="text-xs text-slate-600 leading-relaxed font-semibold whitespace-pre-wrap">
                  {selectedItem.notes}
                </p>
              </div>

              {/* Form Statistics / Summary Section */}
              {selectedItem.metaData && (
                <div className="border-t border-slate-100 pt-5 space-y-4">
                  <h5 className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                    <Layers className="h-4.5 w-4.5 text-slate-400" />
                    <span>ملخص السجل الفني المسجل</span>
                  </h5>
                  
                  {/* Dynamic summaries based on form type */}
                  {selectedItem.formType === "eggs" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-emerald-50/30 border border-emerald-100/50 p-3 rounded-xl text-right">
                        <span className="text-[9px] text-slate-400 block font-bold">إنتاج القاعة 1 (إجمالي)</span>
                        <span className="text-xs font-black text-emerald-800">
                          {formatEggsToCartons(
                            (selectedItem.metaData.hall1 || []).reduce((s: number, r: any) => s + (r.red + r.pale + r.rough + r.dirty + r.broken + r.damaged || 0), 0)
                          )}
                        </span>
                      </div>
                      <div className="bg-emerald-50/30 border border-emerald-100/50 p-3 rounded-xl text-right">
                        <span className="text-[9px] text-slate-400 block font-bold">إنتاج القاعة 2 (إجمالي)</span>
                        <span className="text-xs font-black text-emerald-800">
                          {formatEggsToCartons(
                            (selectedItem.metaData.hall2 || []).reduce((s: number, r: any) => s + (r.red + r.pale + r.rough + r.dirty + r.broken + r.damaged || 0), 0)
                          )}
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedItem.formType === "bird_movement" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-amber-50/30 border border-amber-100/50 p-3 rounded-xl text-right">
                        <span className="text-[9px] text-slate-400 block font-bold">عدد النفوق والهلاكات</span>
                        <span className="text-xs font-black text-amber-800">
                          {selectedItem.metaData.deaths || 0} دجاجة ☠️
                        </span>
                      </div>
                      <div className="bg-amber-50/30 border border-amber-100/50 p-3 rounded-xl text-right">
                        <span className="text-[9px] text-slate-400 block font-bold">استهلاك العلف اليومي</span>
                        <span className="text-xs font-black text-amber-800">
                          {selectedItem.metaData.feedConsumed || 0} كجم 🌾
                        </span>
                      </div>
                      <div className="bg-amber-50/30 border border-amber-100/50 p-3 rounded-xl text-right">
                        <span className="text-[9px] text-slate-400 block font-bold">استهلاك مياه الشرب</span>
                        <span className="text-xs font-black text-amber-800">
                          {selectedItem.metaData.waterConsumed || 0} طن 💧
                        </span>
                      </div>
                      <div className="bg-amber-50/30 border border-amber-100/50 p-3 rounded-xl text-right">
                        <span className="text-[9px] text-slate-400 block font-bold">إجمالي البيض اليومي</span>
                        <span className="text-xs font-black text-amber-800">
                          {formatEggsToCartons(selectedItem.metaData.eggTotal || 0)} 🥚
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedItem.formType === "feed" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-sky-50/30 border border-sky-100/50 p-3 rounded-xl text-right col-span-2">
                        <span className="text-[9px] text-slate-400 block font-bold">رصيد الذرة والصومعة الإبتدائي</span>
                        <span className="text-xs font-black text-sky-800">
                          {selectedItem.metaData.siloCornInitial || 0} كجم ذرة صفراء 🌽
                        </span>
                      </div>
                      <div className="bg-sky-50/30 border border-sky-100/50 p-3 rounded-xl text-right col-span-2">
                        <span className="text-[9px] text-slate-400 block font-bold">رصيد الصويا الإبتدائي</span>
                        <span className="text-xs font-black text-sky-800">
                          {selectedItem.metaData.siloSoyaInitial || 0} كجم كسبة صويا 🌱
                        </span>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* Informative advice */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-start gap-3">
                <Info className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                <p className="text-[10px] text-slate-500 leading-relaxed font-bold">
                  هذا الملف والتوثيقات مخزنة محلياً بالكامل على خادم الإدارة في المجلد المخصص <span className="font-mono text-slate-700 bg-slate-200 px-1 py-0.5 rounded">khairat_management_media</span>، وهو خاضع لعمليات النسخ الاحتياطي التلقائي (USB/Offline Backup).
                </p>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Delete Confirmation Modal - Displayed at the Top of the Screen */}
      {deleteConfirmModal && deleteConfirmModal.open && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-start justify-center pt-8 sm:pt-16 p-4 text-right animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border-2 border-red-500/20 space-y-6 animate-slide-down mt-2">
            <div className="flex items-center gap-3 text-red-600 border-b border-slate-100 pb-4">
              <div className="bg-red-50 p-3 rounded-2xl border border-red-100">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-base">تأكيد عملية الحذف النهائي</h4>
                <p className="text-xs text-slate-400">إجراء لا يمكن التراجع عنه</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-bold">
              هل أنت متأكد من حذف {deleteConfirmModal.itemIds.length === 1 ? "هذه الصورة الميدانية" : `الصور المحددة (${deleteConfirmModal.itemIds.length} صورة)`} من المعرض وقاعدة البيانات؟
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmModal(null)}
                disabled={isDeleting}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                إلغاء الأمر
              </button>
              <button
                onClick={() => executeDelete(deleteConfirmModal.itemIds)}
                disabled={isDeleting}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer shadow-md"
              >
                {isDeleting ? (
                  <span>جاري الحذف...</span>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    <span>تأكيد الحذف النهائي</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FieldGallery;
