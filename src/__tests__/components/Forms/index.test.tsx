import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EggSortingForm } from "../../../components/EggSortingForm";
import { DailyReportForm } from "../../../components/DailyReportForm";
import { FeedInventoryForm } from "../../../components/FeedInventoryForm";
import { EggSortingData, DailyJointData, FeedInventoryData } from "../../../types";

const mockEggSortingData: EggSortingData = {
  date: "2026-08-09",
  hall1: [
    { floor: "السادس", red: 360, pale: 0, rough: 30, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الخامس", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الرابع", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الثالث", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الثاني", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الأول", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
  ],
  hall2: [
    { floor: "السادس", red: 720, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الخامس", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الرابع", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الثالث", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الثاني", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الأول", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
  ],
};

const mockJointData1: DailyJointData = {
  date: "2026-08-09",
  farmId: "1",
  ageDays: 140,
  ageWeeks: 20,
  birdsStart: 25000,
  deaths: 5,
  birdsEnd: 24995,
  feedConsumed: 2800,
  waterConsumed: 6.5,
  tempMax: 24.5,
  tempMin: 19.0,
  humidity: 55,
  eggRed: 18000,
  eggDirty: 100,
  eggRough: 50,
  eggPale: 200,
  eggBroken: 20,
  eggDamaged: 10,
  eggTotal: 18380,
  notes: "ملاحظات القاعة الأولى",
};

const mockJointData2: DailyJointData = {
  ...mockJointData1,
  farmId: "2",
  birdsStart: 24000,
  deaths: 8,
  birdsEnd: 23992,
  notes: "ملاحظات القاعة الثانية",
};

const mockFeedData: FeedInventoryData = {
  monthName: "آب 2026",
  siloCornInitial: 50000,
  siloSoyaInitial: 30000,
  siloLimestoneInitial: 15000,
  usages: Array.from({ length: 31 }, (_, i) => ({
    day: i + 1,
    corn: 1000,
    soya: 500,
    bran: 100,
    oil: 50,
    premix: 20,
    limestone: 40,
    preActive: 10,
    preGrowth: 10,
    antiToxin: 5,
    antiPlus: 5,
    lysine: 5,
    selCage: 5,
    mcp: 10,
  })),
};

describe("Forms Component Suite", () => {
  describe("EggSortingForm", () => {
    it("renders form fields and tables correctly", () => {
      render(
        <EggSortingForm
          data={mockEggSortingData}
          onChange={vi.fn()}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      expect(screen.getByText("فرز وتصنيف إنتاج البيض اليومي")).toBeDefined();
      expect(screen.getByText(/القاعة الأولى/i)).toBeDefined();
      expect(screen.getByText(/القاعة الثانية/i)).toBeDefined();
    });

    it("keeps the report date read-only", () => {
      const handleChange = vi.fn();
      render(
        <EggSortingForm
          data={mockEggSortingData}
          onChange={handleChange}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      const dateInput = screen.getByLabelText("تاريخ تقرير فرز البيض");
      fireEvent.change(dateInput, { target: { value: "2026-08-10" } });

      expect(handleChange).not.toHaveBeenCalled();
      expect(dateInput).toHaveProperty("disabled", true);
    });

    it("does not expose save or reset actions for read-only records", () => {
      const handleSave = vi.fn();
      const handleReset = vi.fn();

      render(
        <EggSortingForm
          data={mockEggSortingData}
          onChange={vi.fn()}
          onReset={handleReset}
          onSave={handleSave}
        />
      );

      expect(screen.queryByRole("button", { name: /حفظ وتحديث السحابي/i })).toBeNull();
      expect(screen.queryByRole("button", { name: /تصفير فرز بيض اليوم الحالي|تصفير اليوم|إعادة تعيين/i })).toBeNull();
      expect(handleSave).not.toHaveBeenCalled();
      expect(handleReset).not.toHaveBeenCalled();
    });
  });

  describe("DailyReportForm", () => {
    it("renders form fields and farm switcher", () => {
      render(
        <DailyReportForm
          joint1={mockJointData1}
          joint2={mockJointData2}
          onChange={vi.fn()}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      expect(screen.getByText("التقرير اليومي المشترك (حركة القاعة والإنتاج)")).toBeDefined();
      expect(screen.getByText("القاعة الأولى")).toBeDefined();
      expect(screen.getByText("القاعة الثانية")).toBeDefined();
    });

    it("keeps report fields read-only", () => {
      const handleChange = vi.fn();
      render(
        <DailyReportForm
          joint1={mockJointData1}
          joint2={mockJointData2}
          onChange={handleChange}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      // Input for age in days
      const ageDaysInputs = screen.getAllByRole("spinbutton");
      // Find the one corresponding to ageDays
      const ageDaysInput = ageDaysInputs.find(
        (input) => (input as HTMLInputElement).value === "140"
      );

      if (ageDaysInput) {
        fireEvent.change(ageDaysInput, { target: { value: "147" } });
        expect(handleChange).not.toHaveBeenCalled();
      }

      expect(ageDaysInput).toHaveProperty("readOnly", true);
      expect(screen.getAllByRole("spinbutton").every((input) => {
        const element = input as HTMLInputElement;
        return element.readOnly || element.disabled;
      })).toBe(true);
      expect(screen.getByLabelText("تاريخ التقرير اليومي المشترك")).toHaveProperty("disabled", true);
      expect(screen.getByRole("textbox")).toHaveProperty("readOnly", true);
    });

    it("does not expose cloud save or reset actions", () => {
      render(
        <DailyReportForm
          joint1={mockJointData1}
          joint2={mockJointData2}
          onChange={vi.fn()}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      expect(screen.queryByRole("button", { name: /حفظ التقرير السحابي|حفظ السحابي/i })).toBeNull();
      expect(screen.queryByRole("button", { name: /تصفير سجل اليوم|تصفير تاريخي/i })).toBeNull();
    });

    it("displays threshold alert when temperature exceeds limit", () => {
      const highTempData: DailyJointData = {
        ...mockJointData1,
        tempMax: 35.0, // Exceeds normal temp threshold
      };

      render(
        <DailyReportForm
          joint1={highTempData}
          joint2={mockJointData2}
          onChange={vi.fn()}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      expect(screen.getByRole("alert")).toBeDefined();
      expect(screen.getByText(/تنبيه بيولوجي/i)).toBeDefined();
    });

    it("switches farms and updates view", () => {
      render(
        <DailyReportForm
          joint1={mockJointData1}
          joint2={mockJointData2}
          onChange={vi.fn()}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      const farm2Btn = screen.getByRole("button", { name: "عرض بيانات القاعة الثانية" });
      fireEvent.click(farm2Btn);

      expect(screen.getByText("الملاحظات الإدارية وتقرير المشرف للقاعة 2")).toBeDefined();
    });
  });

  describe("FeedInventoryForm", () => {
    it("renders feed inventory and silo status cards", () => {
      render(
        <FeedInventoryForm
          data={mockFeedData}
          onChange={vi.fn()}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      expect(screen.getByText("سجل إنتاج ومخزون الأعلاف الشهرية")).toBeDefined();
      expect(screen.getByText("صومعة الذرة الصفراء (Corn Silo)")).toBeDefined();
      expect(screen.getByText("صومعة كسب الصويا (Soya Silo)")).toBeDefined();
    });

    it("keeps silo and daily usage fields read-only", () => {
      const handleChange = vi.fn();
      render(
        <FeedInventoryForm
          data={mockFeedData}
          onChange={handleChange}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      const cornSiloInput = screen.getByLabelText("الرصيد الأولي المقدر لصومعة الذرة الصفراء");
      fireEvent.change(cornSiloInput, { target: { value: "60000" } });

      expect(handleChange).not.toHaveBeenCalled();
      expect(cornSiloInput).toHaveProperty("readOnly", true);
      expect(screen.getAllByRole("spinbutton").every((input) => {
        const element = input as HTMLInputElement;
        return element.readOnly || element.disabled;
      })).toBe(true);
    });

    it("does not expose cloud save or reset actions", () => {
      render(
        <FeedInventoryForm
          data={mockFeedData}
          onChange={vi.fn()}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      expect(screen.queryByRole("button", { name: /حفظ السجل السحابي|حفظ السحابي/i })).toBeNull();
      expect(screen.queryByRole("button", { name: /تصفير الشهر|تصفير تاريخي للأعلاف/i })).toBeNull();
    });

    it("displays alert status when silo stock is negative or deficit", () => {
      const deficitFeedData: FeedInventoryData = {
        ...mockFeedData,
        siloCornInitial: 5000, // Used is 31000 so remaining will be -26000
      };

      render(
        <FeedInventoryForm
          data={deficitFeedData}
          onChange={vi.fn()}
          onReset={vi.fn()}
          onSave={vi.fn()}
        />
      );

      expect(screen.getByText("مخزن منخفض جداً أو عجز!")).toBeDefined();
    });
  });
});
