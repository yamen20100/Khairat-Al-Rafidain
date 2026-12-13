import ExcelJS from "exceljs";
import { EggSortingData, DailyJointData, FeedInventoryData, formatEggsToCartons, formatEggsCompact } from "../../types";
import { getFloorTotal, styleCell, applyA4PageSetup, triggerExcelDownload, COLOR_MAIN_HEADER_BG, COLOR_SUB_HEADER_BG, COLOR_SECTION_TITLE_BG, COLOR_SECTION_HALL2_BG, COLOR_EGG_RED_BG, COLOR_EGG_RED_TXT, COLOR_EGG_PALE_BG, COLOR_EGG_PALE_TXT, COLOR_EGG_ROUGH_BG, COLOR_EGG_ROUGH_TXT, COLOR_EGG_BROKEN_BG, COLOR_EGG_BROKEN_TXT, COLOR_EGG_DIRTY_BG, COLOR_EGG_DIRTY_TXT, COLOR_EGG_DAMAGED_BG, COLOR_EGG_DAMAGED_TXT, COLOR_EGG_TOTAL_BG, COLOR_EGG_TOTAL_TXT, COLOR_FEED_CORN_BG, COLOR_FEED_CORN_TXT, COLOR_FEED_SOYA_BG, COLOR_FEED_SOYA_TXT, COLOR_FEED_ADD_BG, COLOR_FEED_ADD_TXT, COLOR_BIRD_DEATHS_BG, COLOR_BIRD_DEATHS_TXT, COLOR_BIRD_FEED_BG, COLOR_BIRD_FEED_TXT, COLOR_BIRD_WATER_BG, COLOR_BIRD_WATER_TXT, COLOR_BIRD_TEMP_BG, COLOR_BIRD_TEMP_TXT, COLOR_SUM_ROW_BG, COLOR_SUM_ROW_TXT, COLOR_SUM_ROW_HALL2_BG, COLOR_SUM_ROW_HALL2_TXT } from "./shared";
export const exportFeedDailyExcel = async (feedInv: FeedInventoryData, date: string, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("استهلاك العلف اليومي");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", true);

  worksheet.columns = [
    { width: 14 }, // مكون العلف / اليوم
    { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 },
    { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }
  ];

  const todayDay = new Date(date).getDate() || 1;
  const todayFeed = feedInv.usages.find((u) => u.day === todayDay) || {
    day: todayDay, corn: 0, soya: 0, bran: 0, oil: 0, premix: 0, limestone: 0,
    preActive: 0, preGrowth: 0, antiToxin: 0, antiPlus: 0, lysine: 0, selCage: 0, mcp: 0
  };

  // Title
  worksheet.mergeCells("A1:N1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "تقرير معمل العلف اليومي وصوامع المواد الاستراتيجية";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0369A1" });
  worksheet.getRow(1).height = 45;

  // Metadata
  worksheet.mergeCells("A2:G2");
  worksheet.getCell("A2").value = `التاريخ: ${date}`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  worksheet.mergeCells("H2:N2");
  worksheet.getCell("H2").value = `المسؤول: ${feedInv.workerName || "غير محدد"} | صوامع ومخازن العلف`;
  styleCell(worksheet.getCell("H2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  worksheet.getRow(3).height = 15;

  // Table Title
  worksheet.mergeCells("A4:N4");
  worksheet.getCell("A4").value = "كميات استهلاك المكونات والمواد المضافة لليوم (كجم)";
  styleCell(worksheet.getCell("A4"), { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF0284C7", horizontal: "right" });
  worksheet.getRow(4).height = 32;

  // Headers
  const headers = ["اليوم", "ذرة", "صويا", "نخالة", "زيت", "بريمكس", "كلس", "برى اكتف", "برى كروث", "مضاد تسمم", "مضاد++", "لايسين", "سلكاج", "mcp"];
  headers.forEach((h, idx) => {
    const cell = worksheet.getCell(5, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
  });
  worksheet.getRow(5).height = 28;

  // Usage Row
  const row = worksheet.getRow(6);
  row.height = 30;
  row.getCell(1).value = `يوم ${todayFeed.day}`;
  styleCell(row.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });

  row.getCell(2).value = `${todayFeed.corn} كجم`; styleCell(row.getCell(2), { bold: true, bgColor: COLOR_FEED_CORN_BG, color: COLOR_FEED_CORN_TXT });
  row.getCell(3).value = `${todayFeed.soya} كجم`; styleCell(row.getCell(3), { bold: true, bgColor: COLOR_FEED_SOYA_BG, color: COLOR_FEED_SOYA_TXT });
  row.getCell(4).value = `${todayFeed.bran} كجم`; styleCell(row.getCell(4));
  row.getCell(5).value = `${todayFeed.oil} كجم`; styleCell(row.getCell(5));
  row.getCell(6).value = `${todayFeed.premix} كجم`; styleCell(row.getCell(6));
  row.getCell(7).value = `${todayFeed.limestone} كجم`; styleCell(row.getCell(7));

  row.getCell(8).value = `${todayFeed.preActive} كجم`; styleCell(row.getCell(8), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(9).value = `${todayFeed.preGrowth} كجم`; styleCell(row.getCell(9), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(10).value = `${todayFeed.antiToxin} كجم`; styleCell(row.getCell(10), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(11).value = `${todayFeed.antiPlus} كجم`; styleCell(row.getCell(11), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(12).value = `${todayFeed.lysine} كجم`; styleCell(row.getCell(12), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(13).value = `${todayFeed.selCage} كجم`; styleCell(row.getCell(13), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(14).value = `${todayFeed.mcp} كجم`; styleCell(row.getCell(14), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });

  // Silo Section
  worksheet.getRow(7).height = 20;

  worksheet.mergeCells("A8:D8");
  const siloTitle = worksheet.getCell("A8");
  siloTitle.value = "أرصدة الصوامع الاستراتيجية المتبقية بالطن";
  styleCell(siloTitle, { bold: true, size: 12, color: "FFFFFFFF", bgColor: COLOR_SECTION_TITLE_BG, horizontal: "right" });
  worksheet.getRow(8).height = 30;

  const siloHeaders = ["الصومعة المعنية", "الرصيد الافتتاحي (كجم)", "المسحوب اليومي (كجم)", "الرصيد المتبقي بالصومعة (كجم)"];
  siloHeaders.forEach((sh, idx) => {
    const cell = worksheet.getCell(9, idx + 1);
    cell.value = sh;
    styleCell(cell, { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
  });
  worksheet.getRow(9).height = 28;

  // Corn Row
  const rowCorn = worksheet.getRow(10);
  rowCorn.height = 28;
  rowCorn.getCell(1).value = "صومعة الذرة الصفراء (Corn Silo)";
  styleCell(rowCorn.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  rowCorn.getCell(2).value = feedInv.siloCornInitial;
  styleCell(rowCorn.getCell(2));
  rowCorn.getCell(3).value = todayFeed.corn;
  styleCell(rowCorn.getCell(3));
  rowCorn.getCell(4).value = feedInv.siloCornInitial - todayFeed.corn;
  styleCell(rowCorn.getCell(4), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });

  // Soya Row
  const rowSoya = worksheet.getRow(11);
  rowSoya.height = 28;
  rowSoya.getCell(1).value = "صومعة كسب الصويا (Soya Silo)";
  styleCell(rowSoya.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  rowSoya.getCell(2).value = feedInv.siloSoyaInitial;
  styleCell(rowSoya.getCell(2));
  rowSoya.getCell(3).value = todayFeed.soya;
  styleCell(rowSoya.getCell(3));
  rowSoya.getCell(4).value = feedInv.siloSoyaInitial - todayFeed.soya;
  styleCell(rowSoya.getCell(4), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });

  // Limestone Row
  const rowLimestone = worksheet.getRow(12);
  rowLimestone.height = 28;
  rowLimestone.getCell(1).value = "رصيد الكلس / الحجر (Limestone)";
  styleCell(rowLimestone.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  const siloLimestoneInitial = feedInv.siloLimestoneInitial !== undefined ? feedInv.siloLimestoneInitial : 15000;
  rowLimestone.getCell(2).value = siloLimestoneInitial;
  styleCell(rowLimestone.getCell(2));
  rowLimestone.getCell(3).value = todayFeed.limestone;
  styleCell(rowLimestone.getCell(3));
  rowLimestone.getCell(4).value = siloLimestoneInitial - todayFeed.limestone;
  styleCell(rowLimestone.getCell(4), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });

  // Signature Row
  const sigRowIndex = 14;
  worksheet.mergeCells(`A${sigRowIndex}:N${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤول الفني / مسجل التقرير: ${feedInv.workerName || "غير محدد"}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = (feedInv.workerName || "غير_محدد").replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `تقرير_استهلاك_العلف_اليومي_${safeWorkerName}_${date}.xlsx`);
};

/**
 * 4. Export FEED MILL MONTHLY (Colored Excel Landscape)
 */
export const exportFeedMonthlyExcel = async (feedInv: FeedInventoryData, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("حركة الأعلاف الشهرية");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", false);

  worksheet.columns = [
    { width: 9 }, // اليوم
    { width: 9 }, { width: 9 }, { width: 8 }, { width: 8 }, { width: 8 }, { width: 8 },
    { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 },
    { width: 14 } // مجموع اليوم
  ];

  const getFeedTotalCol = (field: string) => feedInv.usages.reduce((s, u) => s + ((u as any)[field] || 0), 0);

  const totalCorn = getFeedTotalCol("corn");
  const totalSoya = getFeedTotalCol("soya");
  const totalBran = getFeedTotalCol("bran");
  const totalOil = getFeedTotalCol("oil");
  const totalPremix = getFeedTotalCol("premix");
  const totalLimestone = getFeedTotalCol("limestone");
  const totalPreActive = getFeedTotalCol("preActive");
  const totalPreGrowth = getFeedTotalCol("preGrowth");
  const totalAntiToxin = getFeedTotalCol("antiToxin");
  const totalAntiPlus = getFeedTotalCol("antiPlus");
  const totalLysine = getFeedTotalCol("lysine");
  const totalSelCage = getFeedTotalCol("selCage");
  const totalMcp = getFeedTotalCol("mcp");

  const totalFeedSum = totalCorn + totalSoya + totalBran + totalOil + totalPremix + totalLimestone +
                       totalPreActive + totalPreGrowth + totalAntiToxin + totalAntiPlus + totalLysine + totalSelCage + totalMcp;

  const cornRemaining = feedInv.siloCornInitial - totalCorn;
  const soyaRemaining = feedInv.siloSoyaInitial - totalSoya;
  const limestoneInitial = feedInv.siloLimestoneInitial !== undefined ? feedInv.siloLimestoneInitial : 15000;
  const limestoneRemaining = limestoneInitial - totalLimestone;

  // Title
  worksheet.mergeCells("A1:O1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = `سجل إنتاج ومخزون شهر: ${feedInv.monthName || "التراكمي"}`;
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0C4A6E" });
  worksheet.getRow(1).height = 45;

  // Metadata
  worksheet.mergeCells("A2:G2");
  worksheet.getCell("A2").value = `رصيد الذرة المتبقي: ${cornRemaining.toLocaleString()} كجم | رصيد الصويا المتبقي: ${soyaRemaining.toLocaleString()} كجم | رصيد الكلس المتبقي: ${limestoneRemaining.toLocaleString()} كجم`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF1E293B", bgColor: "FFF1F5F9", horizontal: "right" });

  worksheet.mergeCells("H2:O2");
  worksheet.getCell("H2").value = `مسجل السجل: ${feedInv.workerName || "غير محدد"} | حركة الأعلاف الشهرية الملونة A4`;
  styleCell(worksheet.getCell("H2"), { bold: true, size: 11, color: "FF475569", bgColor: "FFF1F5F9", horizontal: "left" });
  worksheet.getRow(2).height = 28;

  worksheet.getRow(3).height = 15;

  // Table Headers
  const hCols = [
    { name: "اليوم", bg: "FF1E293B", fg: "FFFFFFFF" },
    { name: "ذرة", bg: "FF92400E", fg: "FFFFFFFF" },
    { name: "صويا", bg: "FF581C87", fg: "FFFFFFFF" },
    { name: "نخالة", bg: "FFE2E8F0", fg: "FF334155" },
    { name: "زيت", bg: "FFE2E8F0", fg: "FF334155" },
    { name: "بريمكس", bg: "FFE2E8F0", fg: "FF334155" },
    { name: "كلس", bg: "FFE2E8F0", fg: "FF334155" },
    { name: "برى اكتف", bg: "FF0891B2", fg: "FFFFFFFF" },
    { name: "برى كروث", bg: "FF0891B2", fg: "FFFFFFFF" },
    { name: "مضاد تسمم", bg: "FF0891B2", fg: "FFFFFFFF" },
    { name: "مضاد++", bg: "FF0891B2", fg: "FFFFFFFF" },
    { name: "لايسين", bg: "FF0891B2", fg: "FFFFFFFF" },
    { name: "سلكاج", bg: "FF0891B2", fg: "FFFFFFFF" },
    { name: "mcp", bg: "FF0891B2", fg: "FFFFFFFF" },
    { name: "مجموع اليوم", bg: "FF0284C7", fg: "FFFFFFFF" }
  ];

  hCols.forEach((col, idx) => {
    const cell = worksheet.getCell(5, idx + 1);
    cell.value = col.name;
    styleCell(cell, { bold: true, bgColor: col.bg, color: col.fg });
  });
  worksheet.getRow(5).height = 28;

  // Usage Rows
  feedInv.usages.forEach((row, idx) => {
    const rowNum = 6 + idx;
    const r = worksheet.getRow(rowNum);
    r.height = 25;

    r.getCell(1).value = `يوم ${row.day}`;
    styleCell(r.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });

    const rowTotal = (row.corn || 0) + (row.soya || 0) + (row.bran || 0) + (row.oil || 0) + (row.premix || 0) + (row.limestone || 0) +
                     (row.preActive || 0) + (row.preGrowth || 0) + (row.antiToxin || 0) + (row.antiPlus || 0) + (row.lysine || 0) + (row.selCage || 0) + (row.mcp || 0);

    r.getCell(2).value = row.corn; styleCell(r.getCell(2), { bold: true, bgColor: COLOR_FEED_CORN_BG, color: COLOR_FEED_CORN_TXT });
    r.getCell(3).value = row.soya; styleCell(r.getCell(3), { bold: true, bgColor: COLOR_FEED_SOYA_BG, color: COLOR_FEED_SOYA_TXT });
    r.getCell(4).value = row.bran; styleCell(r.getCell(4));
    r.getCell(5).value = row.oil; styleCell(r.getCell(5));
    r.getCell(6).value = row.premix; styleCell(r.getCell(6));
    r.getCell(7).value = row.limestone; styleCell(r.getCell(7));

    r.getCell(8).value = row.preActive; styleCell(r.getCell(8), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
    r.getCell(9).value = row.preGrowth; styleCell(r.getCell(9), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
    r.getCell(10).value = row.antiToxin; styleCell(r.getCell(10), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
    r.getCell(11).value = row.antiPlus; styleCell(r.getCell(11), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
    r.getCell(12).value = row.lysine; styleCell(r.getCell(12), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
    r.getCell(13).value = row.selCage; styleCell(r.getCell(13), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
    r.getCell(14).value = row.mcp; styleCell(r.getCell(14), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });

    r.getCell(15).value = rowTotal;
    styleCell(r.getCell(15), { bold: true, bgColor: COLOR_EGG_TOTAL_BG, color: COLOR_EGG_TOTAL_TXT });
  });

  // Total Row
  const totalRowIndex = 6 + feedInv.usages.length;
  const totalRow = worksheet.getRow(totalRowIndex);
  totalRow.height = 35;
  totalRow.getCell(1).value = "الإجمالي";
  styleCell(totalRow.getCell(1), { bold: true, bgColor: "FFBFDBFE", color: "FF1E40AF" });

  totalRow.getCell(2).value = totalCorn; styleCell(totalRow.getCell(2), { bold: true, bgColor: COLOR_FEED_CORN_BG, color: COLOR_FEED_CORN_TXT });
  totalRow.getCell(3).value = totalSoya; styleCell(totalRow.getCell(3), { bold: true, bgColor: COLOR_FEED_SOYA_BG, color: COLOR_FEED_SOYA_TXT });
  totalRow.getCell(4).value = totalBran; styleCell(totalRow.getCell(4), { bold: true, bgColor: "FFF1F5F9", color: "FF334155" });
  totalRow.getCell(5).value = totalOil; styleCell(totalRow.getCell(5), { bold: true, bgColor: "FFF1F5F9", color: "FF334155" });
  totalRow.getCell(6).value = totalPremix; styleCell(totalRow.getCell(6), { bold: true, bgColor: "FFF1F5F9", color: "FF334155" });
  totalRow.getCell(7).value = totalLimestone; styleCell(totalRow.getCell(7), { bold: true, bgColor: "FFF1F5F9", color: "FF334155" });

  totalRow.getCell(8).value = totalPreActive; styleCell(totalRow.getCell(8), { bold: true, bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  totalRow.getCell(9).value = totalPreGrowth; styleCell(totalRow.getCell(9), { bold: true, bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  totalRow.getCell(10).value = totalAntiToxin; styleCell(totalRow.getCell(10), { bold: true, bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  totalRow.getCell(11).value = totalAntiPlus; styleCell(totalRow.getCell(11), { bold: true, bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  totalRow.getCell(12).value = totalLysine; styleCell(totalRow.getCell(12), { bold: true, bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  totalRow.getCell(13).value = totalSelCage; styleCell(totalRow.getCell(13), { bold: true, bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  totalRow.getCell(14).value = totalMcp; styleCell(totalRow.getCell(14), { bold: true, bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });

  totalRow.getCell(15).value = totalFeedSum;
  styleCell(totalRow.getCell(15), { bold: true, bgColor: "FF1E40AF", color: "FFFFFFFF" });

  // Signature Row
  const sigRowIndex = totalRowIndex + 2;
  worksheet.mergeCells(`A${sigRowIndex}:O${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤول الفني / مسجل السجل: ${feedInv.workerName || "غير محدد"}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = (feedInv.workerName || "غير_محدد").replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `سجل_إنتاج_أعلاف_دواجن_خيرات_الرافدين_${safeWorkerName}_${feedInv.monthName}.xlsx`);
};

/**
 * 5. Export FEED MILL WEEKLY (7-Day Colored Excel Landscape)
 */
export const exportFeedWeeklyExcel = async (feedInv: FeedInventoryData, date: string, returnBuffer?: boolean) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("حركة الأعلاف الأسبوعية (7 أيام)");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", false);

  worksheet.columns = [
    { width: 14 }, // اليوم / التاريخ
    { width: 9 }, { width: 9 }, { width: 8 }, { width: 8 }, { width: 8 }, { width: 8 },
    { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 9 },
    { width: 15 } // مجموع اليوم
  ];

  // Title
  worksheet.mergeCells("A1:O1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "التقرير الأسبوعي لاستهلاك ومكونات أعلاف دواجن خيرات الرافدين (7 أيام)";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FFB45309" });
  worksheet.getRow(1).height = 42;

  // Metadata
  worksheet.mergeCells("A2:G2");
  worksheet.getCell("A2").value = `النوع: تقرير استهلاك أسبوعي مفصل للمعمل | الأسبوع المنتهي: ${date}`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  worksheet.mergeCells("H2:O2");
  worksheet.getCell("H2").value = `تاريخ الاستخراج: ${new Date().toISOString().split("T")[0]} | المسؤول: ${feedInv.workerName || "غير محدد"}`;
  styleCell(worksheet.getCell("H2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 26;
  worksheet.getRow(3).height = 12;

  // Header Row
  const headers = [
    "اليوم / التاريخ",
    "ذرة صفراء", "كسبة صويا", "نخالة", "زيت نباتي", "بريمكس", "حجر جيري",
    "Pre-Active", "Pre-Growth", "مضاد سموم", "Anti-Plus", "لايسين", "Sel-Cage", "MCP",
    "المجموع الكلي (كغم)"
  ];
  const hRow = worksheet.getRow(4);
  hRow.height = 30;
  headers.forEach((h, idx) => {
    const c = hRow.getCell(idx + 1);
    c.value = h;
    styleCell(c, {
      bold: true,
      size: 9,
      bgColor: idx === 0 ? "FF1E293B" : idx === 14 ? "FF1E40AF" : idx < 7 ? "FF047857" : "FFD97706",
      color: "FFFFFFFF"
    });
  });

  const arabicDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  let baseDate = new Date(date);
  if (isNaN(baseDate.getTime())) baseDate = new Date();

  const usagesList = feedInv.usages || [];
  let colSums = new Array(13).fill(0);

  for (let i = 6; i >= 0; i--) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() - i);
    const dayStr = d.toISOString().split("T")[0];
    const dayName = arabicDays[d.getDay()];

    const matchingUsage = usagesList.find((u: any) => u.day === d.getDate() || u.date === dayStr) || usagesList[i % Math.max(1, usagesList.length)] || {} as any;
    const isToday = i === 0;

    const values = [
      matchingUsage.corn || 0,
      matchingUsage.soya || 0,
      matchingUsage.bran || 0,
      matchingUsage.oil || 0,
      matchingUsage.premix || 0,
      matchingUsage.limestone || 0,
      matchingUsage.preActive || 0,
      matchingUsage.preGrowth || 0,
      matchingUsage.antiToxin || 0,
      matchingUsage.antiPlus || 0,
      matchingUsage.lysine || 0,
      matchingUsage.selCage || 0,
      matchingUsage.mcp || 0,
    ];

    const daySum = values.reduce((a, b) => a + b, 0);
    values.forEach((v, idx) => { colSums[idx] += v; });

    const row = worksheet.addRow([
      `${dayName} (${dayStr})`,
      ...values.map(v => v > 0 ? v.toLocaleString() : "-"),
      daySum.toLocaleString()
    ]);
    row.height = 24;
    const isAlt = i % 2 === 0;
    for (let c = 1; c <= 15; c++) {
      styleCell(row.getCell(c), {
        size: 9,
        bold: c === 1 || c === 15,
        bgColor: isToday ? "FFFDF4FF" : isAlt ? "FFF8FAFC" : "FFFFFFFF",
        color: c === 15 ? "FF1E40AF" : "FF0F172A"
      });
    }
  }

  // Summary Row
  const totalFeedGrand = colSums.reduce((a, b) => a + b, 0);
  const totalRow = worksheet.addRow([
    "المجموع الأسبوعي",
    ...colSums.map(v => v.toLocaleString()),
    totalFeedGrand.toLocaleString()
  ]);
  totalRow.height = 28;
  for (let c = 1; c <= 15; c++) {
    styleCell(totalRow.getCell(c), {
      bold: true,
      size: 10,
      bgColor: c === 15 ? "FF1E40AF" : "FF0F172A",
      color: "FFFFFFFF"
    });
  }

  // Signature Row
  const sigRowIndex = 14;
  worksheet.mergeCells(`A${sigRowIndex}:O${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤول الفني لمتابعة معمل ومخزن العلف الأسبوعي: ${feedInv.workerName || "غير محدد"}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 30;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = (feedInv.workerName || "غير_محدد").replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `تقرير_استهلاك_العلف_الأسبوعي_${safeWorkerName}_${date}.xlsx`);
};

/**
 * 5. Export BIRD MOVEMENT DAILY (Colored Excel)
 */
