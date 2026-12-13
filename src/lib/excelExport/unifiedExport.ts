import ExcelJS from "exceljs";
import { EggSortingData, DailyJointData, FeedInventoryData, formatEggsToCartons, formatEggsCompact } from "../../types";
import { getFloorTotal, styleCell, applyA4PageSetup, triggerExcelDownload, COLOR_MAIN_HEADER_BG, COLOR_SUB_HEADER_BG, COLOR_SECTION_TITLE_BG, COLOR_SECTION_HALL2_BG, COLOR_EGG_RED_BG, COLOR_EGG_RED_TXT, COLOR_EGG_PALE_BG, COLOR_EGG_PALE_TXT, COLOR_EGG_ROUGH_BG, COLOR_EGG_ROUGH_TXT, COLOR_EGG_BROKEN_BG, COLOR_EGG_BROKEN_TXT, COLOR_EGG_DIRTY_BG, COLOR_EGG_DIRTY_TXT, COLOR_EGG_DAMAGED_BG, COLOR_EGG_DAMAGED_TXT, COLOR_EGG_TOTAL_BG, COLOR_EGG_TOTAL_TXT, COLOR_FEED_CORN_BG, COLOR_FEED_CORN_TXT, COLOR_FEED_SOYA_BG, COLOR_FEED_SOYA_TXT, COLOR_FEED_ADD_BG, COLOR_FEED_ADD_TXT, COLOR_BIRD_DEATHS_BG, COLOR_BIRD_DEATHS_TXT, COLOR_BIRD_FEED_BG, COLOR_BIRD_FEED_TXT, COLOR_BIRD_WATER_BG, COLOR_BIRD_WATER_TXT, COLOR_BIRD_TEMP_BG, COLOR_BIRD_TEMP_TXT, COLOR_SUM_ROW_BG, COLOR_SUM_ROW_TXT, COLOR_SUM_ROW_HALL2_BG, COLOR_SUM_ROW_HALL2_TXT } from "./shared";
import { syncWeeklyEggData, syncMonthlyEggData, syncWeeklyBirdsData, syncMonthlyBirdsData } from "./reportDataSync";
export const exportUnifiedDailyExcel = async (
  joint1: DailyJointData,
  joint2: DailyJointData,
  eggSorting: EggSortingData,
  date: string,
  returnBuffer?: boolean
) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("التقرير الموحد الشامل");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "portrait", true);

  worksheet.columns = [
    { width: 16 }, // A
    { width: 12 }, // B
    { width: 12 }, // C
    { width: 12 }, // D
    { width: 12 }, // E
    { width: 12 }, // F
    { width: 24 }  // G
  ];

  // Helper for Egg Sorting floor totals in Hall 1 and Hall 2
  const getHallSortingTotal = (hall: "hall1" | "hall2", grade: string) => {
    const list = hall === "hall1" ? eggSorting.hall1 : eggSorting.hall2;
    return list.reduce((sum, item: any) => sum + (item[grade] || 0), 0);
  };

  const getHallSortingGrandTotal = (hall: "hall1" | "hall2") => {
    const list = hall === "hall1" ? eggSorting.hall1 : eggSorting.hall2;
    return list.reduce((sum, item) => sum + getFloorTotal(item), 0);
  };

  // Summarize sorting data for Hall 1
  const h1Red = getHallSortingTotal("hall1", "red");
  const h1Dirty = getHallSortingTotal("hall1", "dirty");
  const h1Rough = getHallSortingTotal("hall1", "rough");
  const h1Pale = getHallSortingTotal("hall1", "pale");
  const h1Broken = getHallSortingTotal("hall1", "broken");
  const h1Damaged = getHallSortingTotal("hall1", "damaged");
  const h1TotalEgg = getHallSortingGrandTotal("hall1");

  // Summarize sorting data for Hall 2
  const h2Red = getHallSortingTotal("hall2", "red");
  const h2Dirty = getHallSortingTotal("hall2", "dirty");
  const h2Rough = getHallSortingTotal("hall2", "rough");
  const h2Pale = getHallSortingTotal("hall2", "pale");
  const h2Broken = getHallSortingTotal("hall2", "broken");
  const h2Damaged = getHallSortingTotal("hall2", "damaged");
  const h2TotalEgg = getHallSortingGrandTotal("hall2");

  const totalFeed = joint1.feedConsumed + joint2.feedConsumed;
  const totalDeaths = joint1.deaths + joint2.deaths;
  const totalProduction = joint1.eggTotal + joint2.eggTotal;

  // Title
  worksheet.mergeCells("A1:G1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "التقرير الموحد الشامل - مشروع دواجن خيرات الرافدين";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0F172A" });
  worksheet.getRow(1).height = 50;

  // Metadata
  const allWorkers = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  worksheet.mergeCells("A2:D2");
  worksheet.getCell("A2").value = `المسؤولين: ${allWorkers}`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  worksheet.mergeCells("E2:G2");
  worksheet.getCell("E2").value = `التاريخ: ${date}`;
  styleCell(worksheet.getCell("E2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  worksheet.getRow(3).height = 15;

  // Project Summary Section
  worksheet.mergeCells("A4:G4");
  worksheet.getCell("A4").value = "الخلاصة الإجمالية للمشروع اليوم";
  styleCell(worksheet.getCell("A4"), { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF1E3A8A", horizontal: "right" });
  worksheet.getRow(4).height = 32;

  // Sub headers
  worksheet.mergeCells("A5:B5");
  worksheet.getCell("A5").value = "إجمالي استهلاك العلف (كجم)";
  styleCell(worksheet.getCell("A5"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });

  worksheet.mergeCells("C5:E5");
  worksheet.getCell("C5").value = "إجمالي الهلاكات (طائر)";
  styleCell(worksheet.getCell("C5"), { bold: true, bgColor: "FF7F1D1D", color: "FFFFFFFF" });

  worksheet.mergeCells("F5:G5");
  worksheet.getCell("F5").value = "مجموع الإنتاج الكلي (كرتون وطبق)";
  styleCell(worksheet.getCell("F5"), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });
  worksheet.getRow(5).height = 28;

  // Values
  worksheet.mergeCells("A6:B6");
  worksheet.getCell("A6").value = `${totalFeed.toLocaleString()} كجم`;
  styleCell(worksheet.getCell("A6"), { bold: true, size: 14, bgColor: "FFEFF6FF", color: "FF1E40AF" });

  worksheet.mergeCells("C6:E6");
  worksheet.getCell("C6").value = `${totalDeaths.toLocaleString()} طائر`;
  styleCell(worksheet.getCell("C6"), { bold: true, size: 14, bgColor: "FFFEF2F2", color: "FFB91C1C" });

  worksheet.mergeCells("F6:G6");
  worksheet.getCell("F6").value = `${totalProduction.toLocaleString()} بيضة\n(${formatEggsToCartons(totalProduction)})`;
  styleCell(worksheet.getCell("F6"), { bold: true, size: 11, bgColor: "FFF0FDF4", color: "FF166534" });
  worksheet.getRow(6).height = 45;

  worksheet.getRow(7).height = 15;

  // ==================== HALL 1 SECTION ====================
  worksheet.mergeCells("A8:G8");
  worksheet.getCell("A8").value = "تقرير الإنتاج والحركة - قاعة رقم 1";
  styleCell(worksheet.getCell("A8"), { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF0F766E", horizontal: "right" });
  worksheet.getRow(8).height = 32;

  // Flock Age Row
  worksheet.mergeCells("A9:C9");
  worksheet.getCell("A9").value = "عمر القطيع:";
  styleCell(worksheet.getCell("A9"), { bold: true, bgColor: "FFF0FDFA", color: "FF0F766E", horizontal: "right" });

  worksheet.mergeCells("D9:E9");
  worksheet.getCell("D9").value = `العمر بالأسابيع: ${joint1.ageWeeks} أسبوع`;
  styleCell(worksheet.getCell("D9"), { bold: true, bgColor: "FFF0FDFA" });

  worksheet.mergeCells("F9:G9");
  worksheet.getCell("F9").value = `العمر بالأيام: ${joint1.ageDays} يوم`;
  styleCell(worksheet.getCell("F9"), { bold: true, bgColor: "FFF0FDFA" });
  worksheet.getRow(9).height = 26;

  // Sub section title
  worksheet.mergeCells("A10:G10");
  worksheet.getCell("A10").value = "• حركة الطيور والمدخلات اليومية:";
  styleCell(worksheet.getCell("A10"), { bold: true, bgColor: "FF134E4A", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(10).height = 24;

  // Movement headers
  const headersRow11 = ["العدد بداية اليوم", "الهلاكات", "العدد نهاية اليوم", "العلف المستهلك (كجم)", "الماء (طن)", "مستوى الإنتاج للقاعة", ""];
  headersRow11.forEach((h, idx) => {
    if (idx === 5) {
      worksheet.mergeCells("F11:G11");
      worksheet.getCell("F11").value = "مستوى الإنتاج للقاعة";
      styleCell(worksheet.getCell("F11"), { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
    } else if (idx < 5) {
      const cell = worksheet.getCell(11, idx + 1);
      cell.value = h;
      styleCell(cell, { bold: true, bgColor: idx === 1 ? "FFFCA5A5" : "FF2DD4BF", color: idx === 1 ? "FF7F1D1D" : "FF115E59" });
    }
  });
  worksheet.getRow(11).height = 28;

  // Movement values
  const row12 = worksheet.getRow(12);
  row12.height = 28;
  row12.getCell(1).value = joint1.birdsStart; styleCell(row12.getCell(1));
  row12.getCell(2).value = `${joint1.deaths} رأس`; styleCell(row12.getCell(2), { bold: true, bgColor: COLOR_BIRD_DEATHS_BG, color: COLOR_BIRD_DEATHS_TXT });
  row12.getCell(3).value = joint1.birdsEnd; styleCell(row12.getCell(3));
  row12.getCell(4).value = joint1.feedConsumed; styleCell(row12.getCell(4), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  row12.getCell(5).value = joint1.waterConsumed; styleCell(row12.getCell(5), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  worksheet.mergeCells("F12:G12");
  worksheet.getCell("F12").value = `${joint1.eggTotal.toLocaleString()} بيضة اليوم\n(${formatEggsToCartons(joint1.eggTotal)})`;
  styleCell(worksheet.getCell("F12"), { bold: true, bgColor: "FFE6FFFA", color: "FF0F766E" });

  // Environment Sub-Title
  worksheet.mergeCells("A13:G13");
  worksheet.getCell("A13").value = "• الظروف البيئية للقاعة:";
  styleCell(worksheet.getCell("A13"), { bold: true, bgColor: "FF134E4A", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(13).height = 24;

  // Environment headers
  worksheet.mergeCells("A14:B14");
  worksheet.getCell("A14").value = "الرطوبة (%)";
  styleCell(worksheet.getCell("A14"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });

  worksheet.mergeCells("C14:D14");
  worksheet.getCell("C14").value = "الحرارة الصغرى (°م)";
  styleCell(worksheet.getCell("C14"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });

  worksheet.mergeCells("E14:G14");
  worksheet.getCell("E14").value = "الحرارة العظمى (°م)";
  styleCell(worksheet.getCell("E14"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });
  worksheet.getRow(14).height = 26;

  // Environment values
  worksheet.mergeCells("A15:B15");
  worksheet.getCell("A15").value = `${joint1.humidity}%`;
  styleCell(worksheet.getCell("A15"));

  worksheet.mergeCells("C15:D15");
  worksheet.getCell("C15").value = `${joint1.tempMin} °م`;
  styleCell(worksheet.getCell("C15"), { bold: true, bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });

  worksheet.mergeCells("E15:G15");
  worksheet.getCell("E15").value = `${joint1.tempMax} °م`;
  styleCell(worksheet.getCell("E15"), { bold: true, bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  worksheet.getRow(15).height = 28;

  // Egg sorting subtitle
  worksheet.mergeCells("A16:G16");
  worksheet.getCell("A16").value = "• تفاصيل تصنيف وإنتاج البيض اليومي للقاعة 1:";
  styleCell(worksheet.getCell("A16"), { bold: true, bgColor: "FF134E4A", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(16).height = 24;

  // Sorting headers
  const sortHeaders = ["الأحمر", "المتسخ", "الخشن", "الشاحب", "الكسر", "التالف", "الإنتاج الكلي"];
  sortHeaders.forEach((sh, idx) => {
    const cell = worksheet.getCell(17, idx + 1);
    cell.value = sh;
    styleCell(cell, { bold: true, bgColor: idx === 6 ? "FF0F766E" : "FFF1F5F9", color: idx === 6 ? "FFFFFFFF" : "FF1E293B" });
  });
  worksheet.getRow(17).height = 28;

  // Sorting values
  const row18 = worksheet.getRow(18);
  row18.height = 28;
  row18.getCell(1).value = h1Red; styleCell(row18.getCell(1), { bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  row18.getCell(2).value = h1Dirty; styleCell(row18.getCell(2), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  row18.getCell(3).value = h1Rough; styleCell(row18.getCell(3), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  row18.getCell(4).value = h1Pale; styleCell(row18.getCell(4), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  row18.getCell(5).value = h1Broken; styleCell(row18.getCell(5), { bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  row18.getCell(6).value = h1Damaged; styleCell(row18.getCell(6), { bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  row18.getCell(7).value = `${h1TotalEgg.toLocaleString()} (${formatEggsToCartons(h1TotalEgg)})`; styleCell(row18.getCell(7), { bold: true, bgColor: "FF0F766E", color: "FFFFFFFF" });

  // Notes
  worksheet.mergeCells("A19:G19");
  const notesCell = worksheet.getCell("A19");
  notesCell.value = `strong_notes_prefix: الملاحظات الإدارية لقاعة 1: ${joint1.notes || "لا توجد ملاحظات مسجلة."}`;
  // We'll clean up the text representation
  notesCell.value = `الملاحظات الإدارية لقاعة 1: ${joint1.notes || "لا توجد ملاحظات مسجلة."}`;
  styleCell(notesCell, { bgColor: "FFF8FAFC", color: "FF475569", horizontal: "right" });
  worksheet.getRow(19).height = 30;

  worksheet.getRow(20).height = 20; // Spacer

  // ==================== HALL 2 SECTION ====================
  worksheet.mergeCells("A21:G21");
  const titleH2 = worksheet.getCell("A21");
  titleH2.value = "تقرير الإنتاج والحركة - قاعة رقم 2";
  styleCell(titleH2, { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF0284C7", horizontal: "right" });
  worksheet.getRow(21).height = 32;

  // Flock Age Row
  worksheet.mergeCells("A22:C22");
  worksheet.getCell("A22").value = "عمر القطيع:";
  styleCell(worksheet.getCell("A22"), { bold: true, bgColor: "FFF0F9FF", color: "FF0284C7", horizontal: "right" });

  worksheet.mergeCells("D22:E22");
  worksheet.getCell("D22").value = `العمر بالأسابيع: ${joint2.ageWeeks} أسبوع`;
  styleCell(worksheet.getCell("D22"), { bold: true, bgColor: "FFF0F9FF" });

  worksheet.mergeCells("F22:G22");
  worksheet.getCell("F22").value = `العمر بالأيام: ${joint2.ageDays} يوم`;
  styleCell(worksheet.getCell("F22"), { bold: true, bgColor: "FFF0F9FF" });
  worksheet.getRow(22).height = 26;

  // Sub section title
  worksheet.mergeCells("A23:G23");
  worksheet.getCell("A23").value = "• حركة الطيور والمدخلات اليومية:";
  styleCell(worksheet.getCell("A23"), { bold: true, bgColor: "FF0C4A6E", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(23).height = 24;

  // Movement headers
  headersRow11.forEach((h, idx) => {
    if (idx === 5) {
      worksheet.mergeCells("F24:G24");
      worksheet.getCell("F24").value = "مستوى الإنتاج للقاعة";
      styleCell(worksheet.getCell("F24"), { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
    } else if (idx < 5) {
      const cell = worksheet.getCell(24, idx + 1);
      cell.value = h;
      styleCell(cell, { bold: true, bgColor: idx === 1 ? "FFFCA5A5" : "FF38BDF8", color: idx === 1 ? "FF7F1D1D" : "FF0369A1" });
    }
  });
  worksheet.getRow(24).height = 28;

  // Movement values
  const row25 = worksheet.getRow(25);
  row25.height = 28;
  row25.getCell(1).value = joint2.birdsStart; styleCell(row25.getCell(1));
  row25.getCell(2).value = `${joint2.deaths} رأس`; styleCell(row25.getCell(2), { bold: true, bgColor: COLOR_BIRD_DEATHS_BG, color: COLOR_BIRD_DEATHS_TXT });
  row25.getCell(3).value = joint2.birdsEnd; styleCell(row25.getCell(3));
  row25.getCell(4).value = joint2.feedConsumed; styleCell(row25.getCell(4), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  row25.getCell(5).value = joint2.waterConsumed; styleCell(row25.getCell(5), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  worksheet.mergeCells("F25:G25");
  worksheet.getCell("F25").value = `${joint2.eggTotal.toLocaleString()} بيضة اليوم\n(${formatEggsToCartons(joint2.eggTotal)})`;
  styleCell(worksheet.getCell("F25"), { bold: true, bgColor: "FFF0F9FF", color: "FF0284C7" });

  // Environment Sub-Title
  worksheet.mergeCells("A26:G26");
  worksheet.getCell("A26").value = "• الظروف البيئية للقاعة:";
  styleCell(worksheet.getCell("A26"), { bold: true, bgColor: "FF0C4A6E", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(26).height = 24;

  // Environment headers
  worksheet.mergeCells("A27:B27");
  worksheet.getCell("A27").value = "الرطوبة (%)";
  styleCell(worksheet.getCell("A27"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });

  worksheet.mergeCells("C27:D27");
  worksheet.getCell("C27").value = "الحرارة الصغرى (°م)";
  styleCell(worksheet.getCell("C27"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });

  worksheet.mergeCells("E27:G27");
  worksheet.getCell("E27").value = "الحرارة العظمى (°م)";
  styleCell(worksheet.getCell("E27"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });
  worksheet.getRow(27).height = 26;

  // Environment values
  worksheet.mergeCells("A28:B28");
  worksheet.getCell("A28").value = `${joint2.humidity}%`;
  styleCell(worksheet.getCell("A28"));

  worksheet.mergeCells("C28:D28");
  worksheet.getCell("C28").value = `${joint2.tempMin} °م`;
  styleCell(worksheet.getCell("C28"), { bold: true, bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });

  worksheet.mergeCells("E28:G28");
  worksheet.getCell("E28").value = `${joint2.tempMax} °م`;
  styleCell(worksheet.getCell("E28"), { bold: true, bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  worksheet.getRow(28).height = 28;

  // Egg sorting subtitle
  worksheet.mergeCells("A29:G29");
  worksheet.getCell("A29").value = "• تفاصيل تصنيف وإنتاج البيض اليومي للقاعة 2:";
  styleCell(worksheet.getCell("A29"), { bold: true, bgColor: "FF0C4A6E", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(29).height = 24;

  // Sorting headers
  sortHeaders.forEach((sh, idx) => {
    const cell = worksheet.getCell(30, idx + 1);
    cell.value = sh;
    styleCell(cell, { bold: true, bgColor: idx === 6 ? "FF0284C7" : "FFF1F5F9", color: idx === 6 ? "FFFFFFFF" : "FF1E293B" });
  });
  worksheet.getRow(30).height = 28;

  // Sorting values
  const row31 = worksheet.getRow(31);
  row31.height = 28;
  row31.getCell(1).value = h2Red; styleCell(row31.getCell(1), { bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  row31.getCell(2).value = h2Dirty; styleCell(row31.getCell(2), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  row31.getCell(3).value = h2Rough; styleCell(row31.getCell(3), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  row31.getCell(4).value = h2Pale; styleCell(row31.getCell(4), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  row31.getCell(5).value = h2Broken; styleCell(row31.getCell(5), { bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  row31.getCell(6).value = h2Damaged; styleCell(row31.getCell(6), { bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  row31.getCell(7).value = `${h2TotalEgg.toLocaleString()} (${formatEggsToCartons(h2TotalEgg)})`; styleCell(row31.getCell(7), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });

  // Notes
  worksheet.mergeCells("A32:G32");
  const notesCellH2 = worksheet.getCell("A32");
  notesCellH2.value = `الملاحظات الإدارية لقاعة 2: ${joint2.notes || "لا توجد ملاحظات مسجلة."}`;
  styleCell(notesCellH2, { bgColor: "FFF8FAFC", color: "FF475569", horizontal: "right" });
  worksheet.getRow(32).height = 30;

  // Signature Row
  const allWorkersForSig = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  const sigRowIndex = 34;
  worksheet.mergeCells(`A${sigRowIndex}:G${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤولين الفنيين القائمين بالتسجيل: ${allWorkersForSig}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = allWorkersForSig.replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `التقرير_الموحد_الشامل_اليومي_${safeWorkerName}_${date}.xlsx`);
};

/**
 * Export UNIFIED WEEKLY REPORT (7-Day Comprehensive Project Overview)
 */
export const exportUnifiedWeeklyExcel = async (
  joint1: DailyJointData,
  joint2: DailyJointData,
  eggSorting: EggSortingData,
  date: string,
  returnBuffer?: boolean
) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("التقرير الموحد الأسبوعي (7 أيام)");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", true);

  worksheet.columns = [
    { width: 18 }, // التاريخ واليوم
    { width: 12 }, // هلاكات 1
    { width: 12 }, // هلاكات 2
    { width: 14 }, // مجموع الهلاكات
    { width: 14 }, // علف 1
    { width: 14 }, // علف 2
    { width: 15 }, // إجمالي العلف
    { width: 13 }, // ماء 1
    { width: 13 }, // ماء 2
    { width: 16 }, // بيض 1
    { width: 16 }, // بيض 2
    { width: 22 }  // إجمالي البيض الكلي
  ];

  // Title
  worksheet.mergeCells("A1:L1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "التقرير الأسبوعي الشامل الموحد لمشروع دواجن خيرات الرافدين (7 أيام)";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0F172A" });
  worksheet.getRow(1).height = 45;

  // Metadata
  worksheet.mergeCells("A2:F2");
  const metaRight = worksheet.getCell("A2");
  metaRight.value = `الأسبوع المنتهي بتاريخ: ${date} | نظام التقارير الموحدة التراكمية`;
  styleCell(metaRight, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  const allWorkers = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  worksheet.mergeCells("G2:L2");
  const metaLeft = worksheet.getCell("G2");
  metaLeft.value = `المسؤولين: ${allWorkers} | مشروع دواجن خيرات الرافدين`;
  styleCell(metaLeft, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  // Headers
  worksheet.mergeCells("A4:A5");
  worksheet.getCell("A4").value = "اليوم / التاريخ";
  styleCell(worksheet.getCell("A4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });

  worksheet.mergeCells("B4:D4");
  worksheet.getCell("B4").value = "الهلاكات والنفوق (رأس)";
  styleCell(worksheet.getCell("B4"), { bold: true, bgColor: "FF991B1B", color: "FFFFFFFF" });

  worksheet.mergeCells("E4:G4");
  worksheet.getCell("E4").value = "استهلاك الأعلاف (كغم)";
  styleCell(worksheet.getCell("E4"), { bold: true, bgColor: "FFB45309", color: "FFFFFFFF" });

  worksheet.mergeCells("H4:I4");
  worksheet.getCell("H4").value = "استهلاك المياه (لتر)";
  styleCell(worksheet.getCell("H4"), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });

  worksheet.mergeCells("J4:L4");
  worksheet.getCell("J4").value = "إنتاج وفرز البيض";
  styleCell(worksheet.getCell("J4"), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });

  worksheet.getRow(4).height = 26;

  const subHeaders = [
    "قاعة 1", "قاعة 2", "إجمالي النفوق",
    "قاعة 1", "قاعة 2", "إجمالي العلف",
    "قاعة 1", "قاعة 2",
    "قاعة 1", "قاعة 2", "الإنتاج الكلي الموحد"
  ];
  subHeaders.forEach((sh, idx) => {
    const c = worksheet.getCell(5, idx + 2);
    c.value = sh;
    styleCell(c, { bold: true, size: 9, bgColor: "FFF1F5F9", color: "FF1E293B" });
  });
  worksheet.getRow(5).height = 24;

  // Fetch real synchronized 7-day data
  const weeklyBirds = await syncWeeklyBirdsData(date, joint1, joint2);
  const weeklyEggs = await syncWeeklyEggData(date, eggSorting);

  const arabicDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

  let totDeathsH1 = 0, totDeathsH2 = 0;
  let totFeedH1 = 0, totFeedH2 = 0;
  let totWaterH1 = 0, totWaterH2 = 0;
  let totEggH1 = 0, totEggH2 = 0;

  for (let i = 0; i < weeklyBirds.length; i++) {
    const pair = weeklyBirds[i];
    const eggRec = weeklyEggs[i] || {} as any;
    const d = new Date(pair.date);
    const dayName = !isNaN(d.getTime()) ? arabicDays[d.getDay()] : `يوم ${i + 1}`;

    const d1 = Number(pair.hall1.deaths) || 0;
    const d2 = Number(pair.hall2.deaths) || 0;
    const f1 = Number(pair.hall1.feedConsumed) || 0;
    const f2 = Number(pair.hall2.feedConsumed) || 0;
    const w1 = Number(pair.hall1.waterConsumed) || 0;
    const w2 = Number(pair.hall2.waterConsumed) || 0;

    // Egg count from eggSorting floor sums or joint fallback
    const eggCount1FromSort = (eggRec.hall1 || []).reduce((s: number, r: any) => s + (r.red||0)+(r.pale||0)+(r.rough||0)+(r.broken||0)+(r.dirty||0)+(r.damaged||0), 0);
    const eggCount2FromSort = (eggRec.hall2 || []).reduce((s: number, r: any) => s + (r.red||0)+(r.pale||0)+(r.rough||0)+(r.broken||0)+(r.dirty||0)+(r.damaged||0), 0);

    const e1 = eggCount1FromSort > 0 ? eggCount1FromSort : (Number(pair.hall1.eggTotal) || 0);
    const e2 = eggCount2FromSort > 0 ? eggCount2FromSort : (Number(pair.hall2.eggTotal) || 0);

    totDeathsH1 += d1; totDeathsH2 += d2;
    totFeedH1 += f1; totFeedH2 += f2;
    totWaterH1 += w1; totWaterH2 += w2;
    totEggH1 += e1; totEggH2 += e2;

    const rowDeaths = d1 + d2;
    const rowFeed = f1 + f2;
    const rowEggs = e1 + e2;

    const row = worksheet.addRow([
      `${dayName} (${pair.date})`,
      d1 > 0 ? d1 : "-",
      d2 > 0 ? d2 : "-",
      rowDeaths > 0 ? rowDeaths : "-",
      f1 > 0 ? f1.toLocaleString() : "-",
      f2 > 0 ? f2.toLocaleString() : "-",
      rowFeed > 0 ? rowFeed.toLocaleString() : "-",
      w1 > 0 ? w1.toLocaleString() : "-",
      w2 > 0 ? w2.toLocaleString() : "-",
      e1 > 0 ? `${e1.toLocaleString()} (${formatEggsCompact(e1)})` : "-",
      e2 > 0 ? `${e2.toLocaleString()} (${formatEggsCompact(e2)})` : "-",
      rowEggs > 0 ? `${rowEggs.toLocaleString()} (${formatEggsToCartons(rowEggs)})` : "-"
    ]);
    row.height = 25;
    for (let c = 1; c <= 12; c++) {
      styleCell(row.getCell(c), {
        size: 9,
        bold: c === 1 || c === 4 || c === 7 || c === 12,
        bgColor: c === 4 ? "FFFEE2E2" : c === 7 ? "FFFEF3C7" : c === 12 ? "FFDCFCE7" : "FFFFFFFF",
        color: c === 4 ? "FF991B1B" : c === 12 ? "FF166534" : "FF1E293B"
      });
    }
  }

  // Summary Row
  const totalRow = worksheet.addRow([
    "المجموع الأسبوعي الكلي",
    totDeathsH1 > 0 ? totDeathsH1 : "-",
    totDeathsH2 > 0 ? totDeathsH2 : "-",
    (totDeathsH1 + totDeathsH2) > 0 ? (totDeathsH1 + totDeathsH2) : "-",
    totFeedH1 > 0 ? totFeedH1.toLocaleString() : "-",
    totFeedH2 > 0 ? totFeedH2.toLocaleString() : "-",
    (totFeedH1 + totFeedH2) > 0 ? (totFeedH1 + totFeedH2).toLocaleString() : "-",
    totWaterH1 > 0 ? totWaterH1.toLocaleString() : "-",
    totWaterH2 > 0 ? totWaterH2.toLocaleString() : "-",
    totEggH1 > 0 ? `${totEggH1.toLocaleString()} (${formatEggsToCartons(totEggH1)})` : "-",
    totEggH2 > 0 ? `${totEggH2.toLocaleString()} (${formatEggsToCartons(totEggH2)})` : "-",
    (totEggH1 + totEggH2) > 0 ? `${(totEggH1 + totEggH2).toLocaleString()} (${formatEggsToCartons(totEggH1 + totEggH2)})` : "-"
  ]);
  totalRow.height = 32;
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
  sigCell.value = `✍️ المسؤولين الفنيين للمشروع الأسبوعي: ${allWorkers}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 30;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join("_").replace(/\s+/g, "_") || "غير_محدد";
  await triggerExcelDownload(workbook, `التقرير_الموحد_الشامل_الأسبوعي_${safeWorkerName}_${date}.xlsx`);
};

/**
 * Export UNIFIED MONTHLY REPORT (30-Day Cumulative Overview)
 */
export const exportUnifiedMonthlyExcel = async (
  joint1: DailyJointData,
  joint2: DailyJointData,
  eggSorting: EggSortingData,
  date: string,
  returnBuffer?: boolean
) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("التقرير الموحد الشهري التراكمي");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", false);

  worksheet.columns = [
    { width: 18 }, // التاريخ واليوم
    { width: 12 }, // هلاكات 1
    { width: 12 }, // هلاكات 2
    { width: 14 }, // مجموع الهلاكات
    { width: 14 }, // علف 1
    { width: 14 }, // علف 2
    { width: 15 }, // إجمالي العلف
    { width: 13 }, // ماء 1
    { width: 13 }, // ماء 2
    { width: 16 }, // بيض 1
    { width: 16 }, // بيض 2
    { width: 22 }  // إجمالي البيض الكلي
  ];

  const yearMonth = date.substring(0, 7);

  // Title
  worksheet.mergeCells("A1:L1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = `التقرير الموحد الشهري التراكمي لمشروع دواجن خيرات الرافدين (${yearMonth})`;
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0F172A" });
  worksheet.getRow(1).height = 45;

  // Metadata
  worksheet.mergeCells("A2:F2");
  const metaRight = worksheet.getCell("A2");
  metaRight.value = `شهر السجل: ${yearMonth} | السجل التراكمي الشامل لكافة القاعات والمعامل`;
  styleCell(metaRight, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });

  const allWorkers = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join(" و ") || "غير محدد";
  worksheet.mergeCells("G2:L2");
  const metaLeft = worksheet.getCell("G2");
  metaLeft.value = `المسؤولين: ${allWorkers} | مشروع دواجن خيرات الرافدين`;
  styleCell(metaLeft, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;

  // Header Rows
  worksheet.mergeCells("A4:A5");
  worksheet.getCell("A4").value = "اليوم / التاريخ";
  styleCell(worksheet.getCell("A4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });

  worksheet.mergeCells("B4:D4");
  worksheet.getCell("B4").value = "الهلاكات والنفوق (رأس)";
  styleCell(worksheet.getCell("B4"), { bold: true, bgColor: "FF991B1B", color: "FFFFFFFF" });

  worksheet.mergeCells("E4:G4");
  worksheet.getCell("E4").value = "استهلاك الأعلاف (كغم)";
  styleCell(worksheet.getCell("E4"), { bold: true, bgColor: "FFB45309", color: "FFFFFFFF" });

  worksheet.mergeCells("H4:I4");
  worksheet.getCell("H4").value = "استهلاك المياه (لتر)";
  styleCell(worksheet.getCell("H4"), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });

  worksheet.mergeCells("J4:L4");
  worksheet.getCell("J4").value = "إنتاج وفرز البيض";
  styleCell(worksheet.getCell("J4"), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });
  worksheet.getRow(4).height = 26;

  const subHeaders = [
    "قاعة 1", "قاعة 2", "إجمالي النفوق",
    "قاعة 1", "قاعة 2", "إجمالي العلف",
    "قاعة 1", "قاعة 2",
    "قاعة 1", "قاعة 2", "الإنتاج الكلي الموحد"
  ];
  subHeaders.forEach((sh, idx) => {
    const c = worksheet.getCell(5, idx + 2);
    c.value = sh;
    styleCell(c, { bold: true, size: 9, bgColor: "FFF1F5F9", color: "FF1E293B" });
  });
  worksheet.getRow(5).height = 24;

  // Fetch real synchronized monthly data
  const monthlyBirds = await syncMonthlyBirdsData(yearMonth, joint1, joint2);
  const monthlyEggs = await syncMonthlyEggData(yearMonth, eggSorting);

  let totDeathsH1 = 0, totDeathsH2 = 0;
  let totFeedH1 = 0, totFeedH2 = 0;
  let totWaterH1 = 0, totWaterH2 = 0;
  let totEggH1 = 0, totEggH2 = 0;

  for (let day = 1; day <= monthlyBirds.length; day++) {
    const pair = monthlyBirds[day - 1];
    const eggRec = monthlyEggs[day - 1] || {} as any;

    const d1 = Number(pair.hall1.deaths) || 0;
    const d2 = Number(pair.hall2.deaths) || 0;
    const f1 = Number(pair.hall1.feedConsumed) || 0;
    const f2 = Number(pair.hall2.feedConsumed) || 0;
    const w1 = Number(pair.hall1.waterConsumed) || 0;
    const w2 = Number(pair.hall2.waterConsumed) || 0;

    const eggCount1FromSort = (eggRec.hall1 || []).reduce((s: number, r: any) => s + (r.red||0)+(r.pale||0)+(r.rough||0)+(r.broken||0)+(r.dirty||0)+(r.damaged||0), 0);
    const eggCount2FromSort = (eggRec.hall2 || []).reduce((s: number, r: any) => s + (r.red||0)+(r.pale||0)+(r.rough||0)+(r.broken||0)+(r.dirty||0)+(r.damaged||0), 0);

    const e1 = eggCount1FromSort > 0 ? eggCount1FromSort : (Number(pair.hall1.eggTotal) || 0);
    const e2 = eggCount2FromSort > 0 ? eggCount2FromSort : (Number(pair.hall2.eggTotal) || 0);

    totDeathsH1 += d1; totDeathsH2 += d2;
    totFeedH1 += f1; totFeedH2 += f2;
    totWaterH1 += w1; totWaterH2 += w2;
    totEggH1 += e1; totEggH2 += e2;

    const rowDeaths = d1 + d2;
    const rowFeed = f1 + f2;
    const rowEggs = e1 + e2;

    const row = worksheet.addRow([
      `يوم ${day} (${pair.date})`,
      d1 > 0 ? d1 : "-",
      d2 > 0 ? d2 : "-",
      rowDeaths > 0 ? rowDeaths : "-",
      f1 > 0 ? f1.toLocaleString() : "-",
      f2 > 0 ? f2.toLocaleString() : "-",
      rowFeed > 0 ? rowFeed.toLocaleString() : "-",
      w1 > 0 ? w1.toLocaleString() : "-",
      w2 > 0 ? w2.toLocaleString() : "-",
      e1 > 0 ? `${e1.toLocaleString()} (${formatEggsCompact(e1)})` : "-",
      e2 > 0 ? `${e2.toLocaleString()} (${formatEggsCompact(e2)})` : "-",
      rowEggs > 0 ? `${rowEggs.toLocaleString()} (${formatEggsToCartons(rowEggs)})` : "-"
    ]);
    row.height = 24;

    for (let c = 1; c <= 12; c++) {
      styleCell(row.getCell(c), {
        size: 9,
        bold: c === 1 || c === 4 || c === 7 || c === 12,
        bgColor: c === 4 ? "FFFEE2E2" : c === 7 ? "FFFEF3C7" : c === 12 ? "FFDCFCE7" : "FFFFFFFF",
        color: c === 4 ? "FF991B1B" : c === 12 ? "FF166534" : "FF1E293B"
      });
    }
  }

  // Monthly Total Row
  const totalRowIndex = monthlyBirds.length + 6;
  const totalRow = worksheet.getRow(totalRowIndex);
  totalRow.height = 35;
  totalRow.getCell(1).value = "المجموع الشهري الكلي";
  styleCell(totalRow.getCell(1), { bold: true, bgColor: "FF0F172A", color: "FFFFFFFF" });

  totalRow.getCell(2).value = totDeathsH1 > 0 ? totDeathsH1 : "-"; styleCell(totalRow.getCell(2), { bold: true, bgColor: "FFFCA5A5", color: "FF991B1B" });
  totalRow.getCell(3).value = totDeathsH2 > 0 ? totDeathsH2 : "-"; styleCell(totalRow.getCell(3), { bold: true, bgColor: "FFFCA5A5", color: "FF991B1B" });
  totalRow.getCell(4).value = (totDeathsH1 + totDeathsH2) > 0 ? (totDeathsH1 + totDeathsH2) : "-"; styleCell(totalRow.getCell(4), { bold: true, bgColor: "FFDC2626", color: "FFFFFFFF" });

  totalRow.getCell(5).value = totFeedH1 > 0 ? totFeedH1.toLocaleString() : "-"; styleCell(totalRow.getCell(5), { bold: true, bgColor: "FFBAE6FD", color: "FF0369A1" });
  totalRow.getCell(6).value = totFeedH2 > 0 ? totFeedH2.toLocaleString() : "-"; styleCell(totalRow.getCell(6), { bold: true, bgColor: "FFBAE6FD", color: "FF0369A1" });
  totalRow.getCell(7).value = (totFeedH1 + totFeedH2) > 0 ? (totFeedH1 + totFeedH2).toLocaleString() : "-"; styleCell(totalRow.getCell(7), { bold: true, bgColor: "FFD97706", color: "FFFFFFFF" });

  totalRow.getCell(8).value = totWaterH1 > 0 ? totWaterH1.toLocaleString() : "-"; styleCell(totalRow.getCell(8), { bold: true, bgColor: "FFE0F7FA", color: "FF006064" });
  totalRow.getCell(9).value = totWaterH2 > 0 ? totWaterH2.toLocaleString() : "-"; styleCell(totalRow.getCell(9), { bold: true, bgColor: "FFE0F7FA", color: "FF006064" });

  totalRow.getCell(10).value = totEggH1 > 0 ? `${totEggH1.toLocaleString()} (${formatEggsToCartons(totEggH1)})` : "-"; styleCell(totalRow.getCell(10), { bold: true, bgColor: "FFBBF7D0", color: "FF166534" });
  totalRow.getCell(11).value = totEggH2 > 0 ? `${totEggH2.toLocaleString()} (${formatEggsToCartons(totEggH2)})` : "-"; styleCell(totalRow.getCell(11), { bold: true, bgColor: "FFBBF7D0", color: "FF166534" });
  totalRow.getCell(12).value = (totEggH1 + totEggH2) > 0 ? `${(totEggH1 + totEggH2).toLocaleString()} (${formatEggsToCartons(totEggH1 + totEggH2)})` : "-"; styleCell(totalRow.getCell(12), { bold: true, bgColor: "FF059669", color: "FFFFFFFF" });

  // Signature Row
  const sigRowIndex = totalRowIndex + 2;
  worksheet.mergeCells(`A${sigRowIndex}:L${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `✍️ المسؤولين الفنيين للمشروع الشهري: ${allWorkers}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;

  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join("_").replace(/\s+/g, "_") || "غير_محدد";
  await triggerExcelDownload(workbook, `التقرير_الموحد_الشامل_الشهري_${safeWorkerName}_${yearMonth}.xlsx`);
};

