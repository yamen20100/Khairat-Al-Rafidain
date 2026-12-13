import React, { useEffect, useState } from "react";
import { Camera, ImageOff, RefreshCw, X, ArrowRight } from "lucide-react";
import { electronBridge } from "../lib/electronBridge";
import { WorkerSubmission } from "../types";

interface WorkerSubmissionImagesProps {
  title: string;
  date?: string;
  formType: "eggs" | "bird_movement";
  hallId?: "1" | "2";
}

const imageUrl = (raw: string): string => {
  if (!raw) return "";
  let url = raw.replace(/\\/g, "/").trim();
  if (url.startsWith("media://")) url = `/uploads/${url.slice("media://".length)}`;
  if (!/^data:|^blob:|^https?:/i.test(url) && !url.startsWith("/")) url = `/${url}`;
  if (typeof window !== "undefined" && window.location.protocol === "file:" && url.startsWith("/")) {
    url = `http://127.0.0.1:3000${url}`;
  }
  try {
    const token = localStorage.getItem("kf_session_token");
    if (token && url.startsWith("/")) url += `${url.includes("?") ? "&" : "?"}sessionToken=${encodeURIComponent(token)}`;
  } catch {}
  return url;
};

const parseValue = (submission: WorkerSubmission): any => {
  try {
    return typeof submission.value === "string" ? JSON.parse(submission.value) : submission.value || {};
  } catch {
    return {};
  }
};

export const WorkerSubmissionImages: React.FC<WorkerSubmissionImagesProps> = ({ title, date, formType, hallId }) => {
  const [items, setItems] = useState<Array<{ id: string; url: string; worker: string; time: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<{ url: string; worker: string; time: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const submissions = await electronBridge.getSubmissions();
      const filtered = (Array.isArray(submissions) ? submissions : []).flatMap((submission: WorkerSubmission) => {
        const value = parseValue(submission);
        const rawType = String(submission.form_type || "").toLowerCase();
        const isEgg = rawType.includes("egg");
        const isMovement = rawType.includes("joint") || rawType.includes("hall") || rawType === "bird_movement";
        if ((formType === "eggs" && !isEgg) || (formType === "bird_movement" && !isMovement)) return [];
        const submissionHall = String(submission.flock_id || value.hall || value.farmId || "");
        if (hallId && submissionHall && submissionHall !== hallId) return [];
        const submissionDate = String(value.date || submission.submission_date || "").slice(0, 10);
        if (date && submissionDate && submissionDate !== date) return [];
        const rawImage = String(submission.media_path || value.imageUrl || "");
        const url = imageUrl(rawImage);
        if (!url) return [];
        return [{
          id: String(submission.id),
          url,
          worker: submission.worker_name || value.workerName || "عامل ميداني",
          time: value.submittedAt || submission.submission_date || "وقت غير محدد",
        }];
      });
      setItems(filtered.slice(0, 8));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const refresh = () => { void load(); };
    window.addEventListener("kf_data_updated", refresh);
    window.addEventListener("kf_gallery_reset", refresh);
    return () => {
      window.removeEventListener("kf_data_updated", refresh);
      window.removeEventListener("kf_gallery_reset", refresh);
    };
  }, [date, formType, hallId]);

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3" aria-label={title}>
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => void load()} className="text-amber-700 hover:text-amber-900" aria-label="تحديث صور العمال"><RefreshCw className="h-4 w-4" /></button>
        <h3 className="font-black text-sm text-amber-950 flex items-center gap-2"><span>{title}</span><Camera className="h-4 w-4 text-amber-600" /></h3>
      </div>
      {loading ? <div className="text-xs text-slate-500 text-right">جاري تحميل صور العمال...</div> : items.length === 0 ? (
        <div className="flex items-center justify-end gap-2 text-xs text-slate-500"><span>لا توجد صورة مرفقة لهذا السجل.</span><ImageOff className="h-4 w-4" /></div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {items.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelectedImage(item)} className="overflow-hidden rounded-xl border border-amber-200 bg-white text-right shadow-sm hover:shadow-md">
              <img src={item.url} alt={`صورة العامل ${item.worker}`} className="h-24 w-full object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} />
              <span className="block px-2 py-1 text-[10px] font-bold text-slate-700 truncate">{item.worker}</span>
              <span className="block px-2 pb-2 text-[9px] text-slate-500 truncate">{item.time}</span>
            </button>
          ))}
        </div>
      )}
      {selectedImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4" role="dialog" aria-modal="true" aria-label="عرض صورة العامل">
          <div className="relative w-full max-w-3xl rounded-2xl bg-white p-3 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 mb-3">
              <button type="button" onClick={() => setSelectedImage(null)} className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200" aria-label="الرجوع وإغلاق الصورة">
                <ArrowRight className="h-4 w-4" />
                <span>رجوع</span>
              </button>
              <div className="text-right">
                <div className="text-sm font-black text-slate-900">صورة العامل: {selectedImage.worker}</div>
                <div className="text-[10px] text-slate-500">{selectedImage.time}</div>
              </div>
              <button type="button" onClick={() => setSelectedImage(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="إغلاق الصورة">
                <X className="h-5 w-5" />
              </button>
            </div>
            <img src={selectedImage.url} alt={`صورة العامل ${selectedImage.worker}`} className="max-h-[75vh] w-full rounded-xl object-contain bg-slate-100" />
          </div>
        </div>
      )}
    </section>
  );
};

export default WorkerSubmissionImages;
