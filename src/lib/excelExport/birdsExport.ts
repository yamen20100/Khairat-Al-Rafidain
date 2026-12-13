import ExcelJS from "exceljs";
import { EggSortingData, DailyJointData, FeedInventoryData, formatEggsToCartons, formatEggsCompact } from "../../types";
import { getFloorTotal, styleCell, applyA4PageSetup, triggerExcelDownload, COLOR_MAIN_HEADER_BG, COLOR_SUB_HEADER_BG, COLOR_SECTION_TITLE_BG, COLOR_SECTION_HALL2_BG, COLOR_EGG_RED_BG, COLOR_EGG_RED_TXT, COLOR_EGG_PALE_BG, COLOR_EGG_PALE_TXT, COLOR_EGG_ROUGH_BG, COLOR_EGG_ROUGH_TXT, COLOR_EGG_BROKEN_BG, COLOR_EGG_BROKEN_TXT, COLOR_EGG_DIRTY_BG, COLOR_EGG_DIRTY_TXT, COLOR_EGG_DAMAGED_BG, COLOR_EGG_DAMAGED_TXT, COLOR_EGG_TOTAL_BG, COLOR_EGG_TOTAL_TXT, COLOR_FEED_CORN_BG, COLOR_FEED_CORN_TXT, COLOR_FEED_SOYA_BG, COLOR_FEED_SOYA_TXT, COLOR_FEED_ADD_BG, COLOR_FEED_ADD_TXT, COLOR_BIRD_DEATHS_BG, COLOR_BIRD_DEATHS_TXT, COLOR_BIRD_FEED_BG, COLOR_BIRD_FEED_TXT, COLOR_BIRD_WATER_BG, COLOR_BIRD_WATER_TXT, COLOR_BIRD_TEMP_BG, COLOR_BIRD_TEMP_TXT, COLOR_SUM_ROW_BG, COLOR_SUM_ROW_TXT, COLOR_SUM_ROW_HALL2_BG, COLOR_SUM_ROW_HALL2_TXT } from "./shared";
import { syncWeeklyBirdsData, syncMonthlyBirdsData } from "./reportDataSync";
export const exportBirdsDailyExcel = async (joint1: DailyJointData, joint2: DailyJointData, date: string, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("حركة الطيور اليومية");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", true);

  worksheet.columns = [
    { width: 18 }, // القاعة المعنية
    { width: 10 }, // العمر (يوم)
    { width: 10 }, // العمر (أسبوع)
    { width: 13 }, // العدد بداية اليوم
    { width: 13 }, // الهلاكات (رأس)
    { width: 13 }, // العدد نهاية اليوم
    { width: 14 }, // العلف اليومي (كجم)
    { width: 14 }, // المياه اليومية (طن)
    { width: 13 }, // الحرارة العظمى
    { width: 13 }, // الحرارة الصغرى
    { width: 13 }, // الرطوبة النسبية
    { width: 22 }  // إجمالي البيض اليومي
  ];

  // Title
  worksheet.mergeCells("A1:L1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "تقرير حركة الطيور والظروف البيئية اليومي للقاعات";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF7F1D1D" });
  worksheet.getRow(1).height = 45;

  // Metadata
  worksheet.mergeCells("A2:F2");
  worksheet.getCell("A2").value = `التاريخ: ${date}`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  const birdWorkers = [joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  worksheet.mergeCells("G2:L2");
  worksheet.getCell("G2").value = `المسؤول: ${birdWorkers} | مشروع دواجن البياض الموحد`;
  styleCell(worksheet.getCell("G2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  worksheet.getRow(3).height = 15;

  // Table Title
  worksheet.mergeCells("A4:L4");
  worksheet.getCell("A4").value = "حركة الطيور اليومية والظروف البيئية بالتفصيل للقاعتين";
  styleCell(worksheet.getCell("A4"), { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF991B1B", horizontal: "right" });
  worksheet.getRow(4).height = 32;

  // Table Headers
  const birdHeaders = [
    "القاعة المعنية", "العمر (يوم)", "العمر (أسبوع)", "العدد بداية اليوم",
    "الهلاكات (رأس)", "العدد نهاية اليوم", "العلف اليومي (كجم)", "المياه اليومية (طن)",
    "الحرارة العظمى (°م)", "الحرارة الصغرى (°م)", "الرطوبة النسبية %", "إجمالي البيض اليومي"
  ];
  birdHeaders.forEach((bh, idx) => {
    const cell = worksheet.getCell(5, idx + 1);
    cell.value = bh;
    styleCell(cell, { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
  });
  worksheet.getRow(5).height = 30;

  // Hall 1
  const r1 = worksheet.getRow(6);
  r1.height = 28;
  r1.getCell(1).value = "قاعة الإنتاج الأولى (1)"; styleCell(r1.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });
  r1.getCell(2).value = `${joint1.ageDays} يوم`; styleCell(r1.getCell(2));
  r1.getCell(3).value = `${joint1.ageWeeks} أسبوع`; styleCell(r1.getCell(3));
  r1.getCell(4).value = joint1.birdsStart; styleCell(r1.getCell(4));
  r1.getCell(5).value = `${joint1.deaths} طائر`; styleCell(r1.getCell(5), { bold: true, bgColor: COLOR_BIRD_DEATHS_BG, color: COLOR_BIRD_DEATHS_TXT });
  r1.getCell(6).value = joint1.birdsEnd; styleCell(r1.getCell(6));
  r1.getCell(7).value = joint1.feedConsumed; styleCell(r1.getCell(7), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  r1.getCell(8).value = joint1.waterConsumed; styleCell(r1.getCell(8), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  r1.getCell(9).value = `${joint1.tempMax} °م`; styleCell(r1.getCell(9), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  r1.getCell(10).value = `${joint1.tempMin} °م`; styleCell(r1.getCell(10), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  r1.getCell(11).value = `${joint1.humidity}%`; styleCell(r1.getCell(11));
  r1.getCell(12).value = `${joint1.eggTotal.toLocaleString()} (${formatEggsToCartons(joint1.eggTotal)})`; styleCell(r1.getCell(12), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });

  // Hall 2
  const r2 = worksheet.getRow(7);
  r2.height = 28;
  r2.getCell(1).value = "قاعة الإنتاج الثانية (2)"; styleCell(r2.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });
  r2.getCell(2).value = `${joint2.ageDays} يوم`; styleCell(r2.getCell(2));
  r2.getCell(3).value = `${joint2.ageWeeks} أسبوع`; styleCell(r2.getCell(3));
  r2.getCell(4).value = joint2.birdsStart; styleCell(r2.getCell(4));
  r2.getCell(5).value = `${joint2.deaths} طائر`; styleCell(r2.getCell(5), { bold: true, bgColor: COLOR_BIRD_DEATHS_BG, color: COLOR_BIRD_DEATHS_TXT });
  r2.getCell(6).value = joint2.birdsEnd; styleCell(r2.getCell(6));
  r2.getCell(7).value = joint2.feedConsumed; styleCell(r2.getCell(7), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  r2.getCell(8).value = joint2.waterConsumed; styleCell(r2.getCell(8), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  r2.getCell(9).value = `${joint2.tempMax} °م`; styleCell(r2.getCell(9), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  r2.getCell(10).value = `${joint2.tempMin} °م`; styleCell(r2.getCell(10), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  r2.getCell(11).value = `${joint2.humidity}%`; styleCell(r2.getCell(11));
  r2.getCell(12).value = `${joint2.eggTotal.toLocaleString()} (${formatEggsToCartons(joint2.eggTotal)})`; styleCell(r2.getCell(12), { bold: true, bgColor: COLOR_SUM_ROW_HALL2_BG, color: COLOR_SUM_ROW_HALL2_TXT });

  // Combined Total
  const rTotal = worksheet.getRow(8);
  rTotal.height = 32;
  rTotal.getCell(1).value = "الإجمالي الموحد"; styleCell(rTotal.getCell(1), { bold: true, bgColor: "FFFEE2E2", color: "FF991B1B" });
  rTotal.getCell(2).value = "-"; styleCell(rTotal.getCell(2));
  rTotal.getCell(3).value = "-"; styleCell(rTotal.getCell(3));
  rTotal.getCell(4).value = joint1.birdsStart + joint2.birdsStart; styleCell(rTotal.getCell(4), { bold: true });
  rTotal.getCell(5).value = `${joint1.deaths + joint2.deaths} طائر`; styleCell(rTotal.getCell(5), { bold: true, bgColor: "FFFCA5A5", color: "FF991B1B" });
  rTotal.getCell(6).value = joint1.birdsEnd + joint2.birdsEnd; styleCell(rTotal.getCell(6), { bold: true });
  rTotal.getCell(7).value = joint1.feedConsumed + joint2.feedConsumed; styleCell(rTotal.getCell(7), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  rTotal.getCell(8).value = joint1.waterConsumed + joint2.waterConsumed; styleCell(rTotal.getCell(8), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  rTotal.getCell(9).value = `أقصى: ${Math.max(joint1.tempMax, joint2.tempMax)}°م`; styleCell(rTotal.getCell(9), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  rTotal.getCell(10).value = `أدنى: ${Math.min(joint1.tempMin, joint2.tempMin)}°م`; styleCell(rTotal.getCell(10), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  rTotal.getCell(11).value = `متوسط: ${((joint1.humidity + joint2.humidity) / 2).toFixed(1)}%`; styleCell(rTotal.getCell(11));
  const combinedEggs = joint1.eggTotal + joint2.eggTotal;
  rTotal.getCell(12).value = `${combinedEggs.toLocaleString()} (${formatEggsToCartons(combinedEggs)})`; styleCell(rTotal.getCell(12), { bold: true, bgColor: "FF10B981", color: "FFFFFFFF" });

  // Spacer
  worksheet.getRow(9).height = 15;

  // Notes Box
  worksheet.mergeCells("A10:L10");
  const notesHeader = worksheet.getCell("A10");
  notesHeader.value = "⚠️ ملاحظات الحقل والعمال الميدانيين لليوم:";
  styleCell(notesHeader, { bold: true, bgColor: "FFF8FAFC", color: "FF0F172A", horizontal: "right" });
  worksheet.getRow(10).height = 24;

  worksheet.mergeCells("A11:L11");
  const notesH1 = worksheet.getCell("A11");
  notesH1.value = `• القاعة الأولى (1): ${joint1.notes || "لا توجد ملاحظات مسجلة."}`;
  styleCell(notesH1, { bgColor: "FFF8FAFC", color: "FF475569", horizontal: "right" });
  worksheet.getRow(11).height = 24;

  worksheet.mergeCells("A12:L12");
  const notesH2 = worksheet.getCell("A12");
  notesH2.value = `• القاعة الثانية (2): ${joint2.notes || "لا توجد ملاحظات مسجلة."}`;
  styleCell(notesH2, { bgColor: "FFF8FAFC", color: "FF475569", horizontal: "right" });
  worksheet.getRow(12).height = 24;

  // Signature Row
  const birdWorkersForSig = [joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  const sigRowIndex = 14;
  worksheet.mergeCells(`A${sigRowIndex}:L${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤول الفني / مسجل التقرير: ${birdWorkersForSig}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = [joint1.workerName, joint2.workerName].filter(Boolean).join("_").replace(/\s+/g, "_") || "غير_محدد";
  await triggerExcelDownload(workbook, `تقرير_حركة_الطيور_اليومية_${safeWorkerName}_${date}.xlsx`);
};

/**
 * 6. Export BIRD MOVEMENT MONTHLY (Colored Excel Landscape)
 */
export const exportBirdsMonthlyExcel = async (joint1: DailyJointData, joint2: DailyJointData, date: string, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("حركة الطيور الشهرية");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", false);

  worksheet.columns = [
    { width: 10 }, // اليوم
    // Hall 1
    { width: 11 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 18 },
    // Hall 2
    { width: 11 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 18 },
    // Total
    { width: 22 } // إجمالي البيض الموحد
  ];

  // Title
  worksheet.mergeCells("A1:L1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "سجل حركة الطيور والأعلاف والمياه التراكمي الشهري للقاعتين (30 يوماً بالتفصيل)";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF4C1D95" });
  worksheet.getRow(1).height = 45;

  // Metadata
  worksheet.mergeCells("A2:F2");
  worksheet.getCell("A2").value = "النوع: تقرير حركة ونفوق تراكمي شهري معتمد للطباعة";
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  const birdWorkers = [joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  worksheet.mergeCells("G2:L2");
  worksheet.getCell("G2").value = `تاريخ التوليد: ${date} | مسجل السجل: ${birdWorkers}`;
  styleCell(worksheet.getCell("G2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  worksheet.getRow(3).height = 15;

  // Header Rows
  worksheet.mergeCells("A4:A5");
  worksheet.getCell("A4").value = "اليوم";
  styleCell(worksheet.getCell("A4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });

  worksheet.mergeCells("B4:F4");
  worksheet.getCell("B4").value = "القاعة الأولى (Hall 1)";
  styleCell(worksheet.getCell("B4"), { bold: true, bgColor: "FF0F766E", color: "FFFFFFFF" });

  worksheet.mergeCells("G4:K4");
  worksheet.getCell("G4").value = "القاعة الثانية (Hall 2)";
  styleCell(worksheet.getCell("G4"), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });

  worksheet.mergeCells("L4:L5");
  worksheet.getCell("L4").value = "إجمالي البيض الموحد";
  styleCell(worksheet.getCell("L4"), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });
  worksheet.getRow(4).height = 28;

  const subCols = [
    "العدد الباقي", "الهلاكات", "العلف كجم", "المياه لتر", "البيض المنتجة",
    "العدد الباقي", "الهلاكات", "العلف كجم", "المياه لتر", "البيض المنتجة"
  ];
  subCols.forEach((sc, idx) => {
    const cell = worksheet.getCell(5, idx + 2);
    cell.value = sc;
    styleCell(cell, { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
  });
  worksheet.getRow(5).height = 26;

  // Synchronize real monthly records for all days of the month
  const yearMonth = date.substring(0, 7);
  const monthlyPairs = await syncMonthlyBirdsData(yearMonth, joint1, joint2);

  let totalD1 = 0, totalF1 = 0, totalW1 = 0, totalE1 = 0;
  let totalD2 = 0, totalF2 = 0, totalW2 = 0, totalE2 = 0;
  let grandEggsSum = 0;

  let currentBirds1 = joint1.birdsStart || 0;
  let currentBirds2 = joint2.birdsStart || 0;

  for (let day = 1; day <= monthlyPairs.length; day++) {
    const pair = monthlyPairs[day - 1];
    const h1 = pair.hall1;
    const h2 = pair.hall2;

    const d1 = Number(h1.deaths) || 0;
    const f1 = Number(h1.feedConsumed) || 0;
    const w1 = Number(h1.waterConsumed) || 0;
    const e1 = Number(h1.eggTotal) || 0;
    const bEnd1 = Number(h1.birdsEnd) || Number(h1.birdsStart) || currentBirds1;

    const d2 = Number(h2.deaths) || 0;
    const f2 = Number(h2.feedConsumed) || 0;
    const w2 = Number(h2.waterConsumed) || 0;
    const e2 = Number(h2.eggTotal) || 0;
    const bEnd2 = Number(h2.birdsEnd) || Number(h2.birdsStart) || currentBirds2;

    if (bEnd1 > 0) currentBirds1 = bEnd1;
    if (bEnd2 > 0) currentBirds2 = bEnd2;

    totalD1 += d1; totalF1 += f1; totalW1 += w1; totalE1 += e1;
    totalD2 += d2; totalF2 += f2; totalW2 += w2; totalE2 += e2;
    grandEggsSum += (e1 + e2);

    const rowNum = 5 + day;
    const row = worksheet.getRow(rowNum);
    row.height = 25;

    row.getCell(1).value = `يوم ${day} (${pair.date})`;
    styleCell(row.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });

    // Hall 1
    row.getCell(2).value = bEnd1 > 0 ? bEnd1.toLocaleString() : "-"; styleCell(row.getCell(2));
    row.getCell(3).value = d1 > 0 ? d1 : "-"; styleCell(row.getCell(3), { bold: d1 > 0, bgColor: d1 > 0 ? COLOR_BIRD_DEATHS_BG : undefined, color: d1 > 0 ? COLOR_BIRD_DEATHS_TXT : undefined });
    row.getCell(4).value = f1 > 0 ? f1.toLocaleString() : "-"; styleCell(row.getCell(4), { bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
    row.getCell(5).value = w1 > 0 ? w1.toLocaleString() : "-"; styleCell(row.getCell(5));
    row.getCell(6).value = e1 > 0 ? `${e1.toLocaleString()} (${formatEggsCompact(e1)})` : "-"; styleCell(row.getCell(6), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });

    // Hall 2
    row.getCell(7).value = bEnd2 > 0 ? bEnd2.toLocaleString() : "-"; styleCell(row.getCell(7));
    row.getCell(8).value = d2 > 0 ? d2 : "-"; styleCell(row.getCell(8), { bold: d2 > 0, bgColor: d2 > 0 ? COLOR_BIRD_DEATHS_BG : undefined, color: d2 > 0 ? COLOR_BIRD_DEATHS_TXT : undefined });
    row.getCell(9).value = f2 > 0 ? f2.toLocaleString() : "-"; styleCell(row.getCell(9), { bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
    row.getCell(10).value = w2 > 0 ? w2.toLocaleString() : "-"; styleCell(row.getCell(10));
    row.getCell(11).value = e2 > 0 ? `${e2.toLocaleString()} (${formatEggsCompact(e2)})` : "-"; styleCell(row.getCell(11), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });

    // Unified Day Total
    const dayTotal = e1 + e2;
    row.getCell(12).value = dayTotal > 0 ? `${dayTotal.toLocaleString()} (${formatEggsCompact(dayTotal)})` : "-";
    styleCell(row.getCell(12), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });
  }

  // Monthly Total Row
  const totalRowIndex = monthlyPairs.length + 6;
  const totalRow = worksheet.getRow(totalRowIndex);
  totalRow.height = 35;
  totalRow.getCell(1).value = "الإجمالي الشهري";
  styleCell(totalRow.getCell(1), { bold: true, bgColor: "FF3B82F6", color: "FFFFFFFF" });

  totalRow.getCell(2).value = currentBirds1 > 0 ? `نهاية: ${currentBirds1.toLocaleString()}` : "-"; styleCell(totalRow.getCell(2), { bold: true, bgColor: "FFBFDBFE" });
  totalRow.getCell(3).value = totalD1; styleCell(totalRow.getCell(3), { bold: true, bgColor: "FFFCA5A5", color: "FF991B1B" });
  totalRow.getCell(4).value = totalF1.toLocaleString(); styleCell(totalRow.getCell(4), { bold: true, bgColor: "FFBAE6FD", color: "FF0369A1" });
  totalRow.getCell(5).value = totalW1.toLocaleString(); styleCell(totalRow.getCell(5), { bold: true, bgColor: "FFE0F7FA", color: "FF006064" });
  totalRow.getCell(6).value = `${totalE1.toLocaleString()} (${formatEggsToCartons(totalE1)})`; styleCell(totalRow.getCell(6), { bold: true, bgColor: "FFBBF7D0", color: "FF166534" });

  totalRow.getCell(7).value = currentBirds2 > 0 ? `نهاية: ${currentBirds2.toLocaleString()}` : "-"; styleCell(totalRow.getCell(7), { bold: true, bgColor: "FFBFDBFE" });
  totalRow.getCell(8).value = totalD2; styleCell(totalRow.getCell(8), { bold: true, bgColor: "FFFCA5A5", color: "FF991B1B" });
  totalRow.getCell(9).value = totalF2.toLocaleString(); styleCell(totalRow.getCell(9), { bold: true, bgColor: "FFBAE6FD", color: "FF0369A1" });
  totalRow.getCell(10).value = totalW2.toLocaleString(); styleCell(totalRow.getCell(10), { bold: true, bgColor: "FFE0F7FA", color: "FF006064" });
  totalRow.getCell(11).value = `${totalE2.toLocaleString()} (${formatEggsToCartons(totalE2)})`; styleCell(totalRow.getCell(11), { bold: true, bgColor: "FFBBF7D0", color: "FF166534" });

  totalRow.getCell(12).value = `${grandEggsSum.toLocaleString()} (${formatEggsToCartons(grandEggsSum)})`;
  styleCell(totalRow.getCell(12), { bold: true, bgColor: "FF10B981", color: "FFFFFFFF" });

  // Signature Row
  const birdWorkersForSig = [joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  const sigRowIndex = totalRowIndex + 2;
  worksheet.mergeCells(`A${sigRowIndex}:L${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤول الفني / مسجل السجل: ${birdWorkersForSig}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = [joint1.workerName, joint2.workerName].filter(Boolean).join("_").replace(/\s+/g, "_") || "غير_محدد";
  await triggerExcelDownload(workbook, `تقرير_حركة_القطيع_الشهري_التراكمي_${safeWorkerName}_${yearMonth}.xlsx`);
};

/**
 * 7. Export BIRD MOVEMENT WEEKLY (7-Day Colored Excel Landscape)
 */
export const exportBirdsWeeklyExcel = async (joint1: DailyJointData, joint2: DailyJointData, date: string, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("حركة الطيور الأسبوعية (7 أيام)");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", false);

  worksheet.columns = [
    { width: 16 }, // اليوم / التاريخ
    // Hall 1
    { width: 11 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 18 },
    // Hall 2
    { width: 11 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 18 },
    // Total
    { width: 22 } // إجمالي البيض الموحد
  ];

  // Title
  worksheet.mergeCells("A1:L1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "التقرير الأسبوعي الشامل لحركة الطيور وصحة القطيع (7 أيام)";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0F766E" });
  worksheet.getRow(1).height = 42;

  // Metadata
  worksheet.mergeCells("A2:F2");
  worksheet.getCell("A2").value = `النوع: تقرير حركة ونفوق أسبوعي معتمد للطباعة | الأسبوع المنتهي: ${date}`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  const birdWorkers = [joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  worksheet.mergeCells("G2:L2");
  worksheet.getCell("G2").value = `تاريخ الاستخراج: ${new Date().toISOString().split("T")[0]} | المسؤول: ${birdWorkers}`;
  styleCell(worksheet.getCell("G2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 26;
  worksheet.getRow(3).height = 12;

  // Header Rows
  worksheet.mergeCells("A4:A5");
  worksheet.getCell("A4").value = "اليوم / التاريخ";
  styleCell(worksheet.getCell("A4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });

  worksheet.mergeCells("B4:F4");
  worksheet.getCell("B4").value = "القاعة الأولى (Hall 1)";
  styleCell(worksheet.getCell("B4"), { bold: true, bgColor: "FF0F766E", color: "FFFFFFFF" });

  worksheet.mergeCells("G4:K4");
  worksheet.getCell("G4").value = "القاعة الثانية (Hall 2)";
  styleCell(worksheet.getCell("G4"), { bold: true, bgColor: "FFB45309", color: "FFFFFFFF" });

  worksheet.mergeCells("L4:L5");
  worksheet.getCell("L4").value = "إجمالي بيض القاعتين الموحد";
  styleCell(worksheet.getCell("L4"), { bold: true, bgColor: "FF4C1D95", color: "FFFFFFFF" });
  worksheet.getRow(4).height = 26;

  const subHeaders = [
    "العدد الحالي", "الهلاك اليومي", "علف (كغم)", "ماء (لتر)", "إنتاج البيض",
    "العدد الحالي", "الهلاك اليومي", "علف (كغم)", "ماء (لتر)", "إنتاج البيض"
  ];
  const r5 = worksheet.getRow(5);
  r5.height = 24;
  subHeaders.forEach((sh, idx) => {
    const c = r5.getCell(idx + 2);
    c.value = sh;
    styleCell(c, { bold: true, size: 9, bgColor: idx < 5 ? "FFCCFBF1" : "FFFEF3C7", color: "FF0F172A" });
  });

  const arabicDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  let baseDate = new Date(date);
  if (isNaN(baseDate.getTime())) baseDate = new Date();

  let sumDeathsH1 = 0, sumFeedH1 = 0, sumWaterH1 = 0, sumEggH1 = 0;
  let sumDeathsH2 = 0, sumFeedH2 = 0, sumWaterH2 = 0, sumEggH2 = 0;

  // Synchronize real 7 days records from DB
  const weeklyPairs = await syncWeeklyBirdsData(date, joint1, joint2);

  for (let i = 0; i < weeklyPairs.length; i++) {
    const pair = weeklyPairs[i];
    const d = new Date(pair.date);
    const dayName = !isNaN(d.getTime()) ? arabicDays[d.getDay()] : `يوم ${i + 1}`;
    const dayStr = pair.date;

    const isToday = dayStr === date;
    const h1 = pair.hall1;
    const h2 = pair.hall2;

    const h1Deaths = Number(h1.deaths) || 0;
    const h1Feed = Number(h1.feedConsumed) || 0;
    const h1Water = Number(h1.waterConsumed) || 0;
    const h1Egg = Number(h1.eggTotal) || 0;
    const h1Birds = Number(h1.birdsEnd) || Number(h1.birdsStart) || 0;

    const h2Deaths = Number(h2.deaths) || 0;
    const h2Feed = Number(h2.feedConsumed) || 0;
    const h2Water = Number(h2.waterConsumed) || 0;
    const h2Egg = Number(h2.eggTotal) || 0;
    const h2Birds = Number(h2.birdsEnd) || Number(h2.birdsStart) || 0;

    sumDeathsH1 += h1Deaths; sumFeedH1 += h1Feed; sumWaterH1 += h1Water; sumEggH1 += h1Egg;
    sumDeathsH2 += h2Deaths; sumFeedH2 += h2Feed; sumWaterH2 += h2Water; sumEggH2 += h2Egg;

    const row = worksheet.addRow([
      `${dayName} (${dayStr})`,
      h1Birds > 0 ? h1Birds.toLocaleString() : "-",
      h1Deaths > 0 ? h1Deaths : "-",
      h1Feed > 0 ? h1Feed.toLocaleString() : "-",
      h1Water > 0 ? h1Water.toLocaleString() : "-",
      h1Egg > 0 ? `${h1Egg.toLocaleString()} (${formatEggsToCartons(h1Egg)})` : "-",
      h2Birds > 0 ? h2Birds.toLocaleString() : "-",
      h2Deaths > 0 ? h2Deaths : "-",
      h2Feed > 0 ? h2Feed.toLocaleString() : "-",
      h2Water > 0 ? h2Water.toLocaleString() : "-",
      h2Egg > 0 ? `${h2Egg.toLocaleString()} (${formatEggsToCartons(h2Egg)})` : "-",
      (h1Egg + h2Egg) > 0 ? `${(h1Egg + h2Egg).toLocaleString()} (${formatEggsToCartons(h1Egg + h2Egg)})` : "-"
    ]);
    row.height = 24;
    const isAlt = i % 2 === 0;
    for (let c = 1; c <= 12; c++) {
      styleCell(row.getCell(c), {
        size: 9,
        bold: c === 1 || c === 12 || c === 3 || c === 8,
        bgColor: isToday ? "FFFDF4FF" : isAlt ? "FFF8FAFC" : "FFFFFFFF",
        color: c === 3 || c === 8 ? "FFB91C1C" : "FF0F172A"
      });
    }
  }

  // Summary Row
  const totalRow = worksheet.addRow([
    "المجموع الأسبوعي",
    "-",
    sumDeathsH1,
    sumFeedH1 > 0 ? sumFeedH1.toLocaleString() : "-",
    sumWaterH1 > 0 ? sumWaterH1.toLocaleString() : "-",
    sumEggH1 > 0 ? `${sumEggH1.toLocaleString()} (${formatEggsToCartons(sumEggH1)})` : "-",
    "-",
    sumDeathsH2,
    sumFeedH2 > 0 ? sumFeedH2.toLocaleString() : "-",
    sumWaterH2 > 0 ? sumWaterH2.toLocaleString() : "-",
    sumEggH2 > 0 ? `${sumEggH2.toLocaleString()} (${formatEggsToCartons(sumEggH2)})` : "-",
    (sumEggH1 + sumEggH2) > 0 ? `${(sumEggH1 + sumEggH2).toLocaleString()} (${formatEggsToCartons(sumEggH1 + sumEggH2)})` : "-"
  ]);
  totalRow.height = 28;
  for (let c = 1; c <= 12; c++) {
    styleCell(totalRow.getCell(c), {
      bold: true,
      size: 10,
      bgColor: "FF0F172A",
      color: "FFFFFFFF"
    });
  }

  // Signature Row
  const sigRowIndex = 14;
  worksheet.mergeCells(`A${sigRowIndex}:L${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤول الفني لمتابعة القطيع الأسبوعي: ${birdWorkers}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 30;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = [joint1.workerName, joint2.workerName].filter(Boolean).join("_").replace(/\s+/g, "_") || "غير_محدد";
  await triggerExcelDownload(workbook, `تقرير_حركة_القطيع_الأسبوعي_${safeWorkerName}_${date}.xlsx`);
};

/**
 * 7. Export UNIFIED DAILY COMPREHENSIVE REPORT (A4 Print Ready Portrait)
 */
