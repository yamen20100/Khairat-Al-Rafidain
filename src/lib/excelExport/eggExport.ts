import ExcelJS from "exceljs";
import { EggSortingData, DailyJointData, FeedInventoryData, formatEggsToCartons, formatEggsCompact } from "../../types";
import { getFloorTotal, styleCell, applyA4PageSetup, triggerExcelDownload, COLOR_MAIN_HEADER_BG, COLOR_SUB_HEADER_BG, COLOR_SECTION_TITLE_BG, COLOR_SECTION_HALL2_BG, COLOR_EGG_RED_BG, COLOR_EGG_RED_TXT, COLOR_EGG_PALE_BG, COLOR_EGG_PALE_TXT, COLOR_EGG_ROUGH_BG, COLOR_EGG_ROUGH_TXT, COLOR_EGG_BROKEN_BG, COLOR_EGG_BROKEN_TXT, COLOR_EGG_DIRTY_BG, COLOR_EGG_DIRTY_TXT, COLOR_EGG_DAMAGED_BG, COLOR_EGG_DAMAGED_TXT, COLOR_EGG_TOTAL_BG, COLOR_EGG_TOTAL_TXT, COLOR_FEED_CORN_BG, COLOR_FEED_CORN_TXT, COLOR_FEED_SOYA_BG, COLOR_FEED_SOYA_TXT, COLOR_FEED_ADD_BG, COLOR_FEED_ADD_TXT, COLOR_BIRD_DEATHS_BG, COLOR_BIRD_DEATHS_TXT, COLOR_BIRD_FEED_BG, COLOR_BIRD_FEED_TXT, COLOR_BIRD_WATER_BG, COLOR_BIRD_WATER_TXT, COLOR_BIRD_TEMP_BG, COLOR_BIRD_TEMP_TXT, COLOR_SUM_ROW_BG, COLOR_SUM_ROW_TXT, COLOR_SUM_ROW_HALL2_BG, COLOR_SUM_ROW_HALL2_TXT } from "./shared";
import { syncWeeklyEggData, syncMonthlyEggData } from "./reportDataSync";
export const exportEggDailyExcel = async (eggSorting: EggSortingData, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("فرز البيض اليومي");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "portrait", true);

  // Column Widths
  worksheet.columns = [
    { width: 14 }, // الطابق
    { width: 16 }, // احمر
    { width: 16 }, // شاحب
    { width: 16 }, // خشن
    { width: 16 }, // كسر
    { width: 16 }, // متسخ
    { width: 16 }, // تالف
    { width: 24 }  // الكلي
  ];

  // Helper to sum a specific column in a hall
  const getHallTotalCol = (hall: "hall1" | "hall2", field: string) => {
    const list = hall === "hall1" ? eggSorting.hall1 : eggSorting.hall2;
    return list.reduce((sum, item: any) => sum + (item[field] || 0), 0);
  };

  const getHallGrandTotal = (hall: "hall1" | "hall2") => {
    const list = hall === "hall1" ? eggSorting.hall1 : eggSorting.hall2;
    return list.reduce((sum, item) => sum + getFloorTotal(item), 0);
  };

  // Row 1: Title
  worksheet.mergeCells("A1:H1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "تقرير فرز البيض - مشروع خيرات الرافدين";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: COLOR_MAIN_HEADER_BG });
  worksheet.getRow(1).height = 45;

  // Row 2: Metadata
  worksheet.mergeCells("A2:D2");
  const metaRight = worksheet.getCell("A2");
  metaRight.value = `التاريخ: ${eggSorting.date}`;
  styleCell(metaRight, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  worksheet.mergeCells("E2:H2");
  const metaLeft = worksheet.getCell("E2");
  metaLeft.value = `المسؤول: ${eggSorting.workerName || "غير محدد"} | المصدر: صالة الفرز`;
  styleCell(metaLeft, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  // Row 3: Blank
  worksheet.getRow(3).height = 15;

  // ==================== HALL 1 ====================
  // Row 4: Hall 1 Title
  worksheet.mergeCells("A4:H4");
  const h1Title = worksheet.getCell("A4");
  h1Title.value = "فرز انتاج القاعة الاولى (Hall 1)";
  styleCell(h1Title, { bold: true, size: 12, color: "FFFFFFFF", bgColor: COLOR_SECTION_TITLE_BG, horizontal: "right" });
  worksheet.getRow(4).height = 32;

  // Row 5: Table Headers
  const h1Headers = ["الطابق", "احمر", "شاحب", "خشن", "كسر", "متسخ", "تالف", "الكلي"];
  h1Headers.forEach((h, idx) => {
    const cell = worksheet.getCell(5, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, size: 11, color: "FFFFFFFF", bgColor: "FF0F766E" }); // Teal Header
  });
  worksheet.getRow(5).height = 28;

  // Rows 6..11: Floors Data
  let currentRowNum = 6;
  eggSorting.hall1.forEach((row) => {
    const r = worksheet.getRow(currentRowNum);
    r.height = 26;

    r.getCell(1).value = row.floor;
    styleCell(r.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });

    const valRed = row.red;
    r.getCell(2).value = valRed > 0 ? `${valRed.toLocaleString()} (${formatEggsCompact(valRed)})` : 0;
    styleCell(r.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });

    const valPale = row.pale;
    r.getCell(3).value = valPale > 0 ? `${valPale.toLocaleString()} (${formatEggsCompact(valPale)})` : 0;
    styleCell(r.getCell(3), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });

    const valRough = row.rough;
    r.getCell(4).value = valRough > 0 ? `${valRough.toLocaleString()} (${formatEggsCompact(valRough, "rough")})` : 0;
    styleCell(r.getCell(4), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });

    const valBroken = row.broken;
    r.getCell(5).value = valBroken > 0 ? `${valBroken.toLocaleString()} (${formatEggsCompact(valBroken, "broken")})` : 0;
    styleCell(r.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });

    const valDirty = row.dirty;
    r.getCell(6).value = valDirty > 0 ? `${valDirty.toLocaleString()} (${formatEggsCompact(valDirty, "dirty")})` : 0;
    styleCell(r.getCell(6), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });

    const valDamaged = row.damaged;
    r.getCell(7).value = valDamaged > 0 ? `${valDamaged.toLocaleString()} (${formatEggsCompact(valDamaged, "damaged")})` : 0;
    styleCell(r.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });

    const totalEggs = getFloorTotal(row);
    r.getCell(8).value = `${totalEggs.toLocaleString()} (${formatEggsCompact(totalEggs)})`;
    styleCell(r.getCell(8), { bold: true, bgColor: COLOR_EGG_TOTAL_BG, color: COLOR_EGG_TOTAL_TXT });

    currentRowNum++;
  });

  // Hall 1 Totals Row
  const h1TotalRow = worksheet.getRow(currentRowNum);
  h1TotalRow.height = 30;
  h1TotalRow.getCell(1).value = "إجمالي القاعة 1";
  styleCell(h1TotalRow.getCell(1), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });

  const t1Red = getHallTotalCol("hall1", "red");
  h1TotalRow.getCell(2).value = t1Red > 0 ? `${t1Red.toLocaleString()} (${formatEggsToCartons(t1Red)})` : 0;
  styleCell(h1TotalRow.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });

  const t1Pale = getHallTotalCol("hall1", "pale");
  h1TotalRow.getCell(3).value = t1Pale > 0 ? `${t1Pale.toLocaleString()} (${formatEggsToCartons(t1Pale)})` : 0;
  styleCell(h1TotalRow.getCell(3), { bold: true, bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });

  const t1Rough = getHallTotalCol("hall1", "rough");
  h1TotalRow.getCell(4).value = t1Rough > 0 ? `${t1Rough.toLocaleString()} (${formatEggsToCartons(t1Rough, "rough")})` : 0;
  styleCell(h1TotalRow.getCell(4), { bold: true, bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });

  const t1Broken = getHallTotalCol("hall1", "broken");
  h1TotalRow.getCell(5).value = t1Broken > 0 ? `${t1Broken.toLocaleString()} (${formatEggsToCartons(t1Broken, "broken")})` : 0;
  styleCell(h1TotalRow.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });

  const t1Dirty = getHallTotalCol("hall1", "dirty");
  h1TotalRow.getCell(6).value = t1Dirty > 0 ? `${t1Dirty.toLocaleString()} (${formatEggsToCartons(t1Dirty, "dirty")})` : 0;
  styleCell(h1TotalRow.getCell(6), { bold: true, bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });

  const t1Damaged = getHallTotalCol("hall1", "damaged");
  h1TotalRow.getCell(7).value = t1Damaged > 0 ? `${t1Damaged.toLocaleString()} (${formatEggsToCartons(t1Damaged, "damaged")})` : 0;
  styleCell(h1TotalRow.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });

  const h1TotalVal = getHallGrandTotal("hall1");
  h1TotalRow.getCell(8).value = `${h1TotalVal.toLocaleString()} (${formatEggsToCartons(h1TotalVal)})`;
  styleCell(h1TotalRow.getCell(8), { bold: true, bgColor: "FF15803D", color: "FFFFFFFF" });

  currentRowNum++;
  // Blank spacer
  worksheet.getRow(currentRowNum).height = 20;
  currentRowNum++;

  // ==================== HALL 2 ====================
  // Section Title Hall 2
  worksheet.mergeCells(`A${currentRowNum}:H${currentRowNum}`);
  const h2Title = worksheet.getCell(`A${currentRowNum}`);
  h2Title.value = "فرز انتاج القاعة الثانية (Hall 2)";
  styleCell(h2Title, { bold: true, size: 12, color: "FFFFFFFF", bgColor: COLOR_SECTION_HALL2_BG, horizontal: "right" });
  worksheet.getRow(currentRowNum).height = 32;
  currentRowNum++;

  // Table Headers Hall 2
  h1Headers.forEach((h, idx) => {
    const cell = worksheet.getCell(currentRowNum, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, size: 11, color: "FFFFFFFF", bgColor: "FF0284C7" }); // Sky Blue Header
  });
  worksheet.getRow(currentRowNum).height = 28;
  currentRowNum++;

  // Hall 2 Data Rows
  eggSorting.hall2.forEach((row) => {
    const r = worksheet.getRow(currentRowNum);
    r.height = 26;

    r.getCell(1).value = row.floor;
    styleCell(r.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });

    const valRed = row.red;
    r.getCell(2).value = valRed > 0 ? `${valRed.toLocaleString()} (${formatEggsCompact(valRed)})` : 0;
    styleCell(r.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });

    const valPale = row.pale;
    r.getCell(3).value = valPale > 0 ? `${valPale.toLocaleString()} (${formatEggsCompact(valPale)})` : 0;
    styleCell(r.getCell(3), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });

    const valRough = row.rough;
    r.getCell(4).value = valRough > 0 ? `${valRough.toLocaleString()} (${formatEggsCompact(valRough, "rough")})` : 0;
    styleCell(r.getCell(4), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });

    const valBroken = row.broken;
    r.getCell(5).value = valBroken > 0 ? `${valBroken.toLocaleString()} (${formatEggsCompact(valBroken, "broken")})` : 0;
    styleCell(r.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });

    const valDirty = row.dirty;
    r.getCell(6).value = valDirty > 0 ? `${valDirty.toLocaleString()} (${formatEggsCompact(valDirty, "dirty")})` : 0;
    styleCell(r.getCell(6), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });

    const valDamaged = row.damaged;
    r.getCell(7).value = valDamaged > 0 ? `${valDamaged.toLocaleString()} (${formatEggsCompact(valDamaged, "damaged")})` : 0;
    styleCell(r.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });

    const totalEggs = getFloorTotal(row);
    r.getCell(8).value = `${totalEggs.toLocaleString()} (${formatEggsCompact(totalEggs)})`;
    styleCell(r.getCell(8), { bold: true, bgColor: COLOR_EGG_TOTAL_BG, color: COLOR_EGG_TOTAL_TXT });

    currentRowNum++;
  });

  // Hall 2 Totals Row
  const h2TotalRow = worksheet.getRow(currentRowNum);
  h2TotalRow.height = 30;
  h2TotalRow.getCell(1).value = "إجمالي القاعة 2";
  styleCell(h2TotalRow.getCell(1), { bold: true, bgColor: COLOR_SUM_ROW_HALL2_BG, color: COLOR_SUM_ROW_HALL2_TXT });

  const t2Red = getHallTotalCol("hall2", "red");
  h2TotalRow.getCell(2).value = t2Red > 0 ? `${t2Red.toLocaleString()} (${formatEggsToCartons(t2Red)})` : 0;
  styleCell(h2TotalRow.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });

  const t2Pale = getHallTotalCol("hall2", "pale");
  h2TotalRow.getCell(3).value = t2Pale > 0 ? `${t2Pale.toLocaleString()} (${formatEggsToCartons(t2Pale)})` : 0;
  styleCell(h2TotalRow.getCell(3), { bold: true, bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });

  const t2Rough = getHallTotalCol("hall2", "rough");
  h2TotalRow.getCell(4).value = t2Rough > 0 ? `${t2Rough.toLocaleString()} (${formatEggsToCartons(t2Rough, "rough")})` : 0;
  styleCell(h2TotalRow.getCell(4), { bold: true, bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });

  const t2Broken = getHallTotalCol("hall2", "broken");
  h2TotalRow.getCell(5).value = t2Broken > 0 ? `${t2Broken.toLocaleString()} (${formatEggsToCartons(t2Broken, "broken")})` : 0;
  styleCell(h2TotalRow.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });

  const t2Dirty = getHallTotalCol("hall2", "dirty");
  h2TotalRow.getCell(6).value = t2Dirty > 0 ? `${t2Dirty.toLocaleString()} (${formatEggsToCartons(t2Dirty, "dirty")})` : 0;
  styleCell(h2TotalRow.getCell(6), { bold: true, bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });

  const t2Damaged = getHallTotalCol("hall2", "damaged");
  h2TotalRow.getCell(7).value = t2Damaged > 0 ? `${t2Damaged.toLocaleString()} (${formatEggsToCartons(t2Damaged, "damaged")})` : 0;
  styleCell(h2TotalRow.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });

  const h2TotalVal = getHallGrandTotal("hall2");
  h2TotalRow.getCell(8).value = `${h2TotalVal.toLocaleString()} (${formatEggsToCartons(h2TotalVal)})`;
  styleCell(h2TotalRow.getCell(8), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });

  // Signature Row
  const sigRowIndex = h2TotalRow.number + 2;
  worksheet.mergeCells(`A${sigRowIndex}:H${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤول الفني / مسجل التقرير: ${eggSorting.workerName || "غير محدد"}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = (eggSorting.workerName || "غير_محدد").replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `تقرير_فرز_البيض_اليومي_${safeWorkerName}_${eggSorting.date}.xlsx`);
};

/**
 * 2. Export EGG SORTING MONTHLY (Colored Excel Landscape)
 */
export const exportEggMonthlyExcel = async (eggSorting: EggSortingData, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("فرز البيض الشهري التراكمي");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", false);

  worksheet.columns = [
    { width: 10 }, // اليوم
    // Hall 1
    { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 18 },
    // Hall 2
    { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 18 }
  ];

  // Title
  worksheet.mergeCells("A1:O1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "سجل فرز وتعبئة البيض التراكمي الشهري (30 يوماً بالتفصيل)";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF1E3B8A" });
  worksheet.getRow(1).height = 45;

  // Metadata
  worksheet.mergeCells("A2:G2");
  const metaRight = worksheet.getCell("A2");
  metaRight.value = "النوع: تقرير إداري تشغيلي شهري للطباعة A4";
  styleCell(metaRight, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  worksheet.mergeCells("H2:O2");
  const metaLeft = worksheet.getCell("H2");
  metaLeft.value = `شهر السجل: ${eggSorting.date.substring(0, 7)} | مسجل السجل: ${eggSorting.workerName || "غير محدد"}`;
  styleCell(metaLeft, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  worksheet.getRow(3).height = 15;

  // Header Rows
  worksheet.mergeCells("A4:A5");
  worksheet.getCell("A4").value = "اليوم";
  styleCell(worksheet.getCell("A4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });

  worksheet.mergeCells("B4:H4");
  worksheet.getCell("B4").value = "فرز وتعبئة القاعة الأولى (Hall 1)";
  styleCell(worksheet.getCell("B4"), { bold: true, bgColor: "FF0F766E", color: "FFFFFFFF" });

  worksheet.mergeCells("I4:O4");
  worksheet.getCell("I4").value = "فرز وتعبئة القاعة الثانية (Hall 2)";
  styleCell(worksheet.getCell("I4"), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });
  worksheet.getRow(4).height = 28;

  const subHeaders = [
    "أحمر", "شاحب", "خشن", "مكسور", "متسخ", "تالف", "إجمالي 1",
    "أحمر", "شاحب", "خشن", "مكسور", "متسخ", "تالف", "إجمالي 2"
  ];
  subHeaders.forEach((sh, idx) => {
    const cell = worksheet.getCell(5, idx + 2);
    cell.value = sh;
    styleCell(cell, { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
  });
  worksheet.getRow(5).height = 26;

  // Synchronize real monthly records for all days of the month
  const targetDate = eggSorting.date || new Date().toISOString().split("T")[0];
  const yearMonth = targetDate.substring(0, 7);
  const monthlyRecords = await syncMonthlyEggData(yearMonth, eggSorting);

  const getRecordHallCol = (record: EggSortingData, hall: "hall1" | "hall2", field: string) => {
    const list = hall === "hall1" ? record.hall1 : record.hall2;
    return (list || []).reduce((sum, item: any) => sum + (Number(item[field]) || 0), 0);
  };

  let totalH1Red = 0, totalH1Pale = 0, totalH1Rough = 0, totalH1Broken = 0, totalH1Dirty = 0, totalH1Damaged = 0, totalH1All = 0;
  let totalH2Red = 0, totalH2Pale = 0, totalH2Rough = 0, totalH2Broken = 0, totalH2Dirty = 0, totalH2Damaged = 0, totalH2All = 0;

  for (let day = 1; day <= monthlyRecords.length; day++) {
    const record = monthlyRecords[day - 1];
    const r1 = getRecordHallCol(record, "hall1", "red");
    const p1 = getRecordHallCol(record, "hall1", "pale");
    const ro1 = getRecordHallCol(record, "hall1", "rough");
    const b1 = getRecordHallCol(record, "hall1", "broken");
    const d1 = getRecordHallCol(record, "hall1", "dirty");
    const dm1 = getRecordHallCol(record, "hall1", "damaged");
    const tot1 = r1 + p1 + ro1 + b1 + d1 + dm1;

    const r2 = getRecordHallCol(record, "hall2", "red");
    const p2 = getRecordHallCol(record, "hall2", "pale");
    const ro2 = getRecordHallCol(record, "hall2", "rough");
    const b2 = getRecordHallCol(record, "hall2", "broken");
    const d2 = getRecordHallCol(record, "hall2", "dirty");
    const dm2 = getRecordHallCol(record, "hall2", "damaged");
    const tot2 = r2 + p2 + ro2 + b2 + d2 + dm2;

    totalH1Red += r1; totalH1Pale += p1; totalH1Rough += ro1; totalH1Broken += b1; totalH1Dirty += d1; totalH1Damaged += dm1; totalH1All += tot1;
    totalH2Red += r2; totalH2Pale += p2; totalH2Rough += ro2; totalH2Broken += b2; totalH2Dirty += d2; totalH2Damaged += dm2; totalH2All += tot2;

    const row = worksheet.getRow(day + 5);
    row.height = 25;
    row.getCell(1).value = `يوم ${day} (${record.date})`;
    styleCell(row.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });

    // Hall 1
    row.getCell(2).value = r1 > 0 ? r1 : "-"; styleCell(row.getCell(2), { bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
    row.getCell(3).value = p1 > 0 ? p1 : "-"; styleCell(row.getCell(3), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
    row.getCell(4).value = ro1 > 0 ? ro1 : "-"; styleCell(row.getCell(4), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
    row.getCell(5).value = b1 > 0 ? b1 : "-"; styleCell(row.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
    row.getCell(6).value = d1 > 0 ? d1 : "-"; styleCell(row.getCell(6), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
    row.getCell(7).value = dm1 > 0 ? dm1 : "-"; styleCell(row.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
    row.getCell(8).value = tot1 > 0 ? `${tot1.toLocaleString()} (${formatEggsCompact(tot1)})` : "-"; styleCell(row.getCell(8), { bold: true, bgColor: COLOR_EGG_TOTAL_BG, color: COLOR_EGG_TOTAL_TXT });

    // Hall 2
    row.getCell(9).value = r2 > 0 ? r2 : "-"; styleCell(row.getCell(9), { bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
    row.getCell(10).value = p2 > 0 ? p2 : "-"; styleCell(row.getCell(10), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
    row.getCell(11).value = ro2 > 0 ? ro2 : "-"; styleCell(row.getCell(11), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
    row.getCell(12).value = b2 > 0 ? b2 : "-"; styleCell(row.getCell(12), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
    row.getCell(13).value = d2 > 0 ? d2 : "-"; styleCell(row.getCell(13), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
    row.getCell(14).value = dm2 > 0 ? dm2 : "-"; styleCell(row.getCell(14), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
    row.getCell(15).value = tot2 > 0 ? `${tot2.toLocaleString()} (${formatEggsCompact(tot2)})` : "-"; styleCell(row.getCell(15), { bold: true, bgColor: "FFF0F9FF", color: "FF0284C7" });
  }

  // Monthly Total Row
  const totalRowIndex = monthlyRecords.length + 6;
  const totalRow = worksheet.getRow(totalRowIndex);
  totalRow.height = 35;
  totalRow.getCell(1).value = "المجموع الشهري";
  styleCell(totalRow.getCell(1), { bold: true, bgColor: "FF94A3B8", color: "FFFFFFFF" });

  totalRow.getCell(2).value = totalH1Red; styleCell(totalRow.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  totalRow.getCell(3).value = totalH1Pale; styleCell(totalRow.getCell(3), { bold: true, bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  totalRow.getCell(4).value = totalH1Rough; styleCell(totalRow.getCell(4), { bold: true, bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  totalRow.getCell(5).value = totalH1Broken; styleCell(totalRow.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  totalRow.getCell(6).value = totalH1Dirty; styleCell(totalRow.getCell(6), { bold: true, bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  totalRow.getCell(7).value = totalH1Damaged; styleCell(totalRow.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  totalRow.getCell(8).value = `${totalH1All.toLocaleString()} (${formatEggsToCartons(totalH1All)})`; styleCell(totalRow.getCell(8), { bold: true, bgColor: "FF22C55E", color: "FFFFFFFF" });

  totalRow.getCell(9).value = totalH2Red; styleCell(totalRow.getCell(9), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  totalRow.getCell(10).value = totalH2Pale; styleCell(totalRow.getCell(10), { bold: true, bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  totalRow.getCell(11).value = totalH2Rough; styleCell(totalRow.getCell(11), { bold: true, bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  totalRow.getCell(12).value = totalH2Broken; styleCell(totalRow.getCell(12), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  totalRow.getCell(13).value = totalH2Dirty; styleCell(totalRow.getCell(13), { bold: true, bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  totalRow.getCell(14).value = totalH2Damaged; styleCell(totalRow.getCell(14), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  totalRow.getCell(15).value = `${totalH2All.toLocaleString()} (${formatEggsToCartons(totalH2All)})`; styleCell(totalRow.getCell(15), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });

  // Signature Row
  const sigRowIndex = totalRowIndex + 2;
  worksheet.mergeCells(`A${sigRowIndex}:O${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤول الفني / مسجل السجل: ${eggSorting.workerName || "غير محدد"}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = (eggSorting.workerName || "غير_محدد").replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `تقرير_فرز_البيض_الشهري_التراكمي_${safeWorkerName}_${yearMonth}.xlsx`);
};

/**
 * 3. Export EGG SORTING WEEKLY (7-Day Colored Excel)
 */
export const exportEggWeeklyExcel = async (eggSorting: EggSortingData, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("فرز البيض الأسبوعي (7 أيام)");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", true);

  worksheet.columns = [
    { width: 18 }, // اليوم / التاريخ
    // Hall 1
    { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 18 },
    // Hall 2
    { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 18 },
    // Weekly grand total
    { width: 22 }
  ];

  // Title
  worksheet.mergeCells("A1:P1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "التقرير الأسبوعي الشامل لإنتاج وفرز البيض (7 أيام)";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF1E3B8A" });
  worksheet.getRow(1).height = 45;

  // Metadata
  const targetDate = eggSorting.date || new Date().toISOString().split("T")[0];
  worksheet.mergeCells("A2:H2");
  const metaRight = worksheet.getCell("A2");
  metaRight.value = `الأسبوع المنتهي بتاريخ: ${targetDate}`;
  styleCell(metaRight, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  worksheet.mergeCells("I2:P2");
  const metaLeft = worksheet.getCell("I2");
  metaLeft.value = `المسؤول: ${eggSorting.workerName || "غير محدد"} | مشروع دواجن خيرات الرافدين`;
  styleCell(metaLeft, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  // Header Rows
  worksheet.mergeCells("A4:A5");
  worksheet.getCell("A4").value = "اليوم / التاريخ";
  styleCell(worksheet.getCell("A4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });

  worksheet.mergeCells("B4:H4");
  worksheet.getCell("B4").value = "إنتاج وفرز القاعة الأولى (1)";
  styleCell(worksheet.getCell("B4"), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });

  worksheet.mergeCells("I4:O4");
  worksheet.getCell("I4").value = "إنتاج وفرز القاعة الثانية (2)";
  styleCell(worksheet.getCell("I4"), { bold: true, bgColor: "FF0369A1", color: "FFFFFFFF" });

  worksheet.mergeCells("P4:P5");
  worksheet.getCell("P4").value = "المجموع اليومي الكلي";
  styleCell(worksheet.getCell("P4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });
  worksheet.getRow(4).height = 26;

  const subHeaders = [
    "أحمر", "شاحب", "خشن", "كسر", "متسخ", "تالف", "كلي القاعة 1",
    "أحمر", "شاحب", "خشن", "كسر", "متسخ", "تالف", "كلي القاعة 2"
  ];
  subHeaders.forEach((sh, idx) => {
    const cell = worksheet.getCell(5, idx + 2);
    cell.value = sh;
    styleCell(cell, { bold: true, size: 10, bgColor: idx === 6 || idx === 13 ? "FFE2E8F0" : "FFF8FAFC", color: "FF334155" });
  });
  worksheet.getRow(5).height = 24;

  // Synchronize real 7 days records from DB
  const weeklyRecords = await syncWeeklyEggData(targetDate, eggSorting);

  const getRecordHallCol = (record: EggSortingData, hall: "hall1" | "hall2", field: string) => {
    const list = hall === "hall1" ? record.hall1 : record.hall2;
    return (list || []).reduce((sum, item: any) => sum + (Number(item[field]) || 0), 0);
  };

  const arabicDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  let totalH1Red = 0, totalH1Pale = 0, totalH1Rough = 0, totalH1Broken = 0, totalH1Dirty = 0, totalH1Damaged = 0, totalH1All = 0;
  let totalH2Red = 0, totalH2Pale = 0, totalH2Rough = 0, totalH2Broken = 0, totalH2Dirty = 0, totalH2Damaged = 0, totalH2All = 0;

  for (let i = 0; i < weeklyRecords.length; i++) {
    const record = weeklyRecords[i];
    const rDate = new Date(record.date);
    const dayName = !isNaN(rDate.getTime()) ? arabicDays[rDate.getDay()] : `يوم ${i + 1}`;

    const r1 = getRecordHallCol(record, "hall1", "red");
    const p1 = getRecordHallCol(record, "hall1", "pale");
    const ro1 = getRecordHallCol(record, "hall1", "rough");
    const b1 = getRecordHallCol(record, "hall1", "broken");
    const d1 = getRecordHallCol(record, "hall1", "dirty");
    const dm1 = getRecordHallCol(record, "hall1", "damaged");
    const tot1 = r1 + p1 + ro1 + b1 + d1 + dm1;

    const r2 = getRecordHallCol(record, "hall2", "red");
    const p2 = getRecordHallCol(record, "hall2", "pale");
    const ro2 = getRecordHallCol(record, "hall2", "rough");
    const b2 = getRecordHallCol(record, "hall2", "broken");
    const d2 = getRecordHallCol(record, "hall2", "dirty");
    const dm2 = getRecordHallCol(record, "hall2", "damaged");
    const tot2 = r2 + p2 + ro2 + b2 + d2 + dm2;

    const dayGrand = tot1 + tot2;

    totalH1Red += r1; totalH1Pale += p1; totalH1Rough += ro1; totalH1Broken += b1; totalH1Dirty += d1; totalH1Damaged += dm1; totalH1All += tot1;
    totalH2Red += r2; totalH2Pale += p2; totalH2Rough += ro2; totalH2Broken += b2; totalH2Dirty += d2; totalH2Damaged += dm2; totalH2All += tot2;

    const row = worksheet.getRow(6 + i);
    row.height = 24;
    row.getCell(1).value = `${dayName} (${record.date})`;
    styleCell(row.getCell(1), { bold: true, bgColor: "FFF1F5F9", color: "FF1E293B" });

    row.getCell(2).value = r1 > 0 ? r1 : "-"; styleCell(row.getCell(2), { bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
    row.getCell(3).value = p1 > 0 ? p1 : "-"; styleCell(row.getCell(3), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
    row.getCell(4).value = ro1 > 0 ? ro1 : "-"; styleCell(row.getCell(4), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
    row.getCell(5).value = b1 > 0 ? b1 : "-"; styleCell(row.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
    row.getCell(6).value = d1 > 0 ? d1 : "-"; styleCell(row.getCell(6), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
    row.getCell(7).value = dm1 > 0 ? dm1 : "-"; styleCell(row.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
    row.getCell(8).value = tot1 > 0 ? `${tot1.toLocaleString()} (${formatEggsCompact(tot1)})` : "-"; styleCell(row.getCell(8), { bold: true, bgColor: "FFF0FDF4", color: "FF166534" });

    row.getCell(9).value = r2 > 0 ? r2 : "-"; styleCell(row.getCell(9), { bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
    row.getCell(10).value = p2 > 0 ? p2 : "-"; styleCell(row.getCell(10), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
    row.getCell(11).value = ro2 > 0 ? ro2 : "-"; styleCell(row.getCell(11), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
    row.getCell(12).value = b2 > 0 ? b2 : "-"; styleCell(row.getCell(12), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
    row.getCell(13).value = d2 > 0 ? d2 : "-"; styleCell(row.getCell(13), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
    row.getCell(14).value = dm2 > 0 ? dm2 : "-"; styleCell(row.getCell(14), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
    row.getCell(15).value = tot2 > 0 ? `${tot2.toLocaleString()} (${formatEggsCompact(tot2)})` : "-"; styleCell(row.getCell(15), { bold: true, bgColor: "FFF0F9FF", color: "FF0284C7" });

    row.getCell(16).value = dayGrand > 0 ? `${dayGrand.toLocaleString()} (${formatEggsToCartons(dayGrand)})` : "-";
    styleCell(row.getCell(16), { bold: true, bgColor: "FFFEF3C7", color: "FF92400E" });
  }

  // Weekly Total Row
  const totalRow = worksheet.getRow(13);
  totalRow.height = 32;
  totalRow.getCell(1).value = "المجموع الأسبوعي";
  styleCell(totalRow.getCell(1), { bold: true, bgColor: "FF0F172A", color: "FFFFFFFF" });

  totalRow.getCell(2).value = totalH1Red; styleCell(totalRow.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  totalRow.getCell(3).value = totalH1Pale; styleCell(totalRow.getCell(3), { bold: true, bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  totalRow.getCell(4).value = totalH1Rough; styleCell(totalRow.getCell(4), { bold: true, bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  totalRow.getCell(5).value = totalH1Broken; styleCell(totalRow.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  totalRow.getCell(6).value = totalH1Dirty; styleCell(totalRow.getCell(6), { bold: true, bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  totalRow.getCell(7).value = totalH1Damaged; styleCell(totalRow.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  totalRow.getCell(8).value = `${totalH1All.toLocaleString()} (${formatEggsToCartons(totalH1All)})`; styleCell(totalRow.getCell(8), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });

  totalRow.getCell(9).value = totalH2Red; styleCell(totalRow.getCell(9), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  totalRow.getCell(10).value = totalH2Pale; styleCell(totalRow.getCell(10), { bold: true, bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  totalRow.getCell(11).value = totalH2Rough; styleCell(totalRow.getCell(11), { bold: true, bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  totalRow.getCell(12).value = totalH2Broken; styleCell(totalRow.getCell(12), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  totalRow.getCell(13).value = totalH2Dirty; styleCell(totalRow.getCell(13), { bold: true, bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  totalRow.getCell(14).value = totalH2Damaged; styleCell(totalRow.getCell(14), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  totalRow.getCell(15).value = `${totalH2All.toLocaleString()} (${formatEggsToCartons(totalH2All)})`; styleCell(totalRow.getCell(15), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });

  const weekGrandTotal = totalH1All + totalH2All;
  totalRow.getCell(16).value = `${weekGrandTotal.toLocaleString()} (${formatEggsToCartons(weekGrandTotal)})`;
  styleCell(totalRow.getCell(16), { bold: true, bgColor: "FFB45309", color: "FFFFFFFF" });

  // Signature Row
  worksheet.mergeCells("A15:P15");
  const sigCell = worksheet.getCell("A15");
  sigCell.value = `✍️ المسؤول الفني لمتابعة الفرز الأسبوعي: ${eggSorting.workerName || "غير محدد"}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(15).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = (eggSorting.workerName || "غير_محدد").replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `تقرير_فرز_البيض_الأسبوعي_${safeWorkerName}_${targetDate}.xlsx`);
};

/**
 * 3. Export FEED MILL DAILY (Colored Excel)
 */
