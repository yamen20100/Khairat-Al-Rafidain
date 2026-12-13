import React, { useMemo, useState } from "react";
import { DailyJointData, TreatmentUsage } from "../types";
import { PackageOpen, Plus, Trash2, Syringe } from "lucide-react";

type Hall = "1" | "2";
type TreatmentCategory = "medicine" | "feed";
interface TreatmentItem {
  id: string;
  name: string;
  unit: string;
  category: TreatmentCategory;
  initialStock: number;
  stock: number;
  dosePerBird: number;
  frequency: number;
  details: string;
}
type TreatmentStore = Record<Hall, TreatmentItem[]>;
const emptyStore = (): TreatmentStore => ({ "1": [], "2": [] });
const makeId = () => {
  try { if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID(); } catch {}
  return `treatment-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};
const normalizeStore = (raw: unknown): TreatmentStore => {
  const source = raw && typeof raw === "object" ? raw as Partial<Record<Hall, unknown>> : {};
  const normalizeHall = (value: unknown): TreatmentItem[] => !Array.isArray(value) ? [] : value
    .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    .map((item, index) => ({
      id: typeof item.id === "string" && item.id ? item.id : `treatment-${Date.now()}-${index}`,
      name: typeof item.name === "string" ? item.name : "",
      unit: typeof item.unit === "string" && item.unit ? item.unit : "مل",
      category: item.category === "feed" ? "feed" : "medicine",
      initialStock: Math.max(0, Number(item.initialStock ?? item.stock) || 0),
      stock: Math.max(0, Number(item.stock) || 0),
      dosePerBird: Math.max(0, Number(item.dosePerBird) || 0),
      frequency: Math.max(1, Number(item.frequency) || 1),
      details: typeof item.details === "string" ? item.details : "",
    }));
  return { "1": normalizeHall(source["1"]), "2": normalizeHall(source["2"]) };
};
const usageTotal = (usage: TreatmentUsage[] | undefined) => (usage || []).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

const TreatmentsInventory: React.FC<{ joint1: DailyJointData; joint2: DailyJointData }> = ({ joint1, joint2 }) => {
  const [hall, setHall] = useState<Hall>("1");
  const category: TreatmentCategory = "medicine";
  const [items, setItems] = useState<TreatmentStore>(() => {
    try { return normalizeStore(JSON.parse(localStorage.getItem("kf_treatments_inventory") || "{}")); } catch { return emptyStore(); }
  });
  const activeJoint = hall === "1" ? joint1 : joint2;
  const birds = Math.max(0, Number(activeJoint?.birdsEnd || activeJoint?.birdsStart) || 0);
  const usages = category === "medicine" ? activeJoint?.treatmentUsages : activeJoint?.feedTreatmentUsages;
  const save = (next: TreatmentStore) => { const safe = normalizeStore(next); setItems(safe); try { localStorage.setItem("kf_treatments_inventory", JSON.stringify(safe)); } catch {} };
  const addItem = () => save({ ...items, [hall]: [...items[hall], { id: makeId(), name: "", unit: "مل", category, initialStock: 0, stock: 0, dosePerBird: 0, frequency: 1, details: "" }] });
  const update = (id: string, field: keyof TreatmentItem, value: string | number) => save({ ...items, [hall]: items[hall].map(item => item.id === id ? { ...item, [field]: ["name", "unit", "category", "details"].includes(field) ? value : Math.max(0, Number(value) || 0) } as TreatmentItem : item) });
  const remove = (id: string) => save({ ...items, [hall]: items[hall].filter(item => item.id !== id) });
  const activeItems = items[hall].filter(item => item.category === category);
  const totalDaily = useMemo(() => activeItems.reduce((sum, item) => sum + birds * item.dosePerBird * Math.max(1, item.frequency), 0), [activeItems, birds]);
  const hallSummary = (["1", "2"] as Hall[]).map(hallId => {
    const joint = hallId === "1" ? joint1 : joint2;
    const list = items[hallId].filter(item => item.category === category);
    const reportUsage = category === "medicine" ? joint?.treatmentUsages : joint?.feedTreatmentUsages;
    return { hallId, birds: Math.max(0, Number(joint?.birdsEnd || joint?.birdsStart) || 0), count: list.length, stock: list.reduce((s, i) => s + i.stock, 0), used: usageTotal(reportUsage) };
  });

  return <div className="bg-white rounded-3xl border border-violet-200 shadow-sm p-5 sm:p-7 space-y-6 text-right">
    <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center border-b border-violet-100 pb-4">
      <div><h2 className="text-xl font-black text-violet-950 flex items-center gap-2"><PackageOpen className="text-violet-600" /> مخزن العلاجات والمواد</h2><p className="text-xs text-slate-500 mt-1">رصيد افتتاحي، مصروف التقرير المشترك، والمتبقي لكل قاعة.</p></div>
      <div className="flex gap-1 bg-violet-50 p-1 rounded-xl"><span className="px-3 py-2 rounded-lg text-xs font-black bg-violet-600 text-white"><Syringe className="inline h-3 w-3 ml-1" />علاجات القاعات فقط</span></div>
    </div>
    <div className="flex bg-slate-100 p-1 rounded-xl w-fit"><button type="button" onClick={() => setHall("1")} className={`px-4 py-2 rounded-lg text-xs font-black ${hall === "1" ? "bg-white shadow text-violet-800" : "text-slate-600"}`}>القاعة الأولى</button><button type="button" onClick={() => setHall("2")} className={`px-4 py-2 rounded-lg text-xs font-black ${hall === "2" ? "bg-white shadow text-violet-800" : "text-slate-600"}`}>القاعة الثانية</button></div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{hallSummary.map(summary => <button type="button" key={summary.hallId} onClick={() => setHall(summary.hallId)} className="text-right rounded-xl border border-violet-100 bg-violet-50/40 p-3"><div className="flex justify-between"><b className="text-violet-900">القاعة {summary.hallId}</b><span className="text-[10px] text-slate-500">{summary.count} مادة</span></div><div className="grid grid-cols-4 gap-2 mt-2 text-[10px]"><span>الطيور<br /><b>{summary.birds.toLocaleString()}</b></span><span>مصروف التقرير<br /><b className="text-rose-700">{summary.used.toLocaleString()}</b></span><span>المتبقي<br /><b className="text-emerald-700">{summary.stock.toLocaleString()}</b></span><span>المطلوب يومياً<br /><b>{(items[summary.hallId].filter(i => i.category === category).reduce((s, i) => s + summary.birds * i.dosePerBird * i.frequency, 0)).toLocaleString()}</b></span></div></button>)}</div>
    <div className="grid grid-cols-3 gap-3 text-center text-xs"><div className="bg-violet-50 rounded-xl p-3"><span className="block text-violet-700">طيور القاعة</span><b className="text-lg">{birds.toLocaleString()}</b></div><div className="bg-rose-50 rounded-xl p-3"><span className="block text-rose-700">مصروف اليوم</span><b className="text-lg">{usageTotal(usages).toLocaleString()}</b></div><div className="bg-emerald-50 rounded-xl p-3"><span className="block text-emerald-700">الاستهلاك المتوقع</span><b className="text-lg">{totalDaily.toLocaleString()}</b></div></div>
    <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-3 text-xs"><b>صرف موثق في التقرير المشترك للقاعة {hall}:</b> {usages?.length ? usages.map((u, i) => <span key={`${u.name}-${i}`} className="inline-block mr-2 mt-1 bg-white rounded-lg px-2 py-1">{u.name}: {u.amount} {u.unit}{u.details ? ` — ${u.details}` : ""}</span>) : <span className="text-slate-500 mr-2">لا يوجد صرف مسجل اليوم</span>}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">{activeItems.map(item => { const used = (usages || []).filter(u => u.name.trim().toLowerCase() === item.name.trim().toLowerCase()).reduce((s, u) => s + (Number(u.amount) || 0), 0); return <div key={`balance-${item.id}`} className="bg-white/80 rounded-lg px-3 py-2 flex justify-between gap-2"><span>{item.name || "مادة غير مسماة"}</span><span className="font-mono text-[10px]">افتتاحي {item.initialStock} − مصروف {used} = <b className="text-emerald-700">متبقي متوقع {Math.max(0, item.initialStock - used)} {item.unit}</b></span></div>; })}</div>
    </div>
    <div className="space-y-3">{activeItems.map(item => <div key={item.id} className="grid grid-cols-2 md:grid-cols-8 gap-2 items-end border border-slate-200 rounded-2xl p-3"><label className="text-[10px] font-bold">اسم المادة<input value={item.name} onChange={e => update(item.id, "name", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" placeholder="مثال: فيتامينات" /></label><label className="text-[10px] font-bold">الوحدة<input value={item.unit} onChange={e => update(item.id, "unit", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">الرصيد الافتتاحي<input type="number" min="0" value={item.initialStock} onChange={e => update(item.id, "initialStock", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">المتبقي الحالي<input type="number" min="0" value={item.stock} onChange={e => update(item.id, "stock", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">جرعة/طير<input type="number" min="0" step="0.001" value={item.dosePerBird} onChange={e => update(item.id, "dosePerBird", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">مرات/يوم<input type="number" min="1" value={item.frequency} onChange={e => update(item.id, "frequency", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">تفاصيل<input value={item.details} onChange={e => update(item.id, "details", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><button type="button" onClick={() => remove(item.id)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg" title="حذف المادة"><Trash2 className="h-4 w-4 mx-auto" /></button></div>)}</div>
    <button type="button" onClick={addItem} className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2.5 rounded-xl text-xs font-black"><Plus className="h-4 w-4" /> إضافة {category === "medicine" ? "علاج" : "علاج علف"} للقاعة {hall}</button>
  </div>;
};
export default TreatmentsInventory;
