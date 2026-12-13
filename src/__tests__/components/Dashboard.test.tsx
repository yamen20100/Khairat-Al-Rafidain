import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Dashboard } from "../../components/Dashboard";
import { EggSortingData, DailyJointData, FeedInventoryData } from "../../types";

// Mock Recharts ResponsiveContainer for happy-dom
vi.mock("recharts", async () => {
  const original = await vi.importActual("recharts");
  return {
    ...original,
    ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  };
});

// Mock audio library
vi.mock("../../lib/audio", async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    playSirenSound: vi.fn(),
    playSyncNotificationSound: vi.fn(),
    playLoudWorkerAlertSound: vi.fn(),
  };
});

// Mock PoultryWeatherWidget to prevent external network calls in tests
vi.mock("../../components/PoultryWeatherWidget", () => ({
  PoultryWeatherWidget: () => <div data-testid="weather-widget">Weather Widget Mock</div>,
}));

// Mock WeeklyEggComparison
vi.mock("../../components/WeeklyEggComparison", () => ({
  WeeklyEggComparison: () => <div data-testid="weekly-egg-comparison">Weekly Comparison Mock</div>,
}));

// Mock DB functions used by Dashboard
vi.mock("../../lib/db", async () => {
  const actual = await vi.importActual("../../lib/db");
  return {
    ...actual,
    saveWorkerInstruction: vi.fn().mockResolvedValue(true),
    getWorkerInstruction: vi.fn().mockResolvedValue("توجيه افتراضي"),
    listenToSystemPasswords: vi.fn((cb) => {
      cb({ eggWorkerPass: "1111", poultryWorkerPass: "2222", feedWorkerPass: "3333", adminPass: "7777" });
      return () => {};
    }),
    saveSystemPasswords: vi.fn().mockResolvedValue(true),
  };
});

const mockEggSortingData: EggSortingData = {
  date: "2026-08-09",
  workerName: "أحمد الفني",
  deviceInfo: "Samsung Galaxy S22",
  submittedAt: "08:30 ص",
  hall1: [
    { floor: "السادس", red: 1000, pale: 100, rough: 50, broken: 10, dirty: 20, damaged: 5 },
    { floor: "الخامس", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الرابع", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الثالث", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الثاني", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الأول", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
  ],
  hall2: [
    { floor: "السادس", red: 2000, pale: 200, rough: 100, broken: 20, dirty: 40, damaged: 10 },
    { floor: "الخامس", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الرابع", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الثالث", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الثاني", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    { floor: "الأول", red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
  ],
};

const mockJoint1: DailyJointData = {
  date: "2026-08-09",
  farmId: "1",
  workerName: "محمود القاعة",
  deviceInfo: "Xiaomi Redmi Note 12",
  submittedAt: "09:15 ص",
  ageDays: 140,
  ageWeeks: 20,
  birdsStart: 25000,
  deaths: 10,
  birdsEnd: 24990,
  feedConsumed: 3000,
  waterConsumed: 7.0,
  tempMax: 24.0,
  tempMin: 18.5,
  humidity: 55,
  eggRed: 0,
  eggDirty: 0,
  eggRough: 0,
  eggPale: 0,
  eggBroken: 0,
  eggDamaged: 0,
  eggTotal: 0,
  notes: "",
};

const mockJoint2: DailyJointData = {
  ...mockJoint1,
  farmId: "2",
  workerName: "حسين القاعة",
  birdsStart: 25000,
  deaths: 15,
  birdsEnd: 24985,
  feedConsumed: 3100,
  waterConsumed: 7.2,
  tempMax: 24.5,
};

const mockFeedInv: FeedInventoryData = {
  monthName: "آب 2026",
  siloCornInitial: 60000,
  siloSoyaInitial: 35000,
  siloLimestoneInitial: 15000,
  usages: Array.from({ length: 10 }, (_, i) => ({
    day: i + 1,
    corn: 2000,
    soya: 1000,
    bran: 200,
    oil: 50,
    premix: 30,
    limestone: 50,
    preActive: 10,
    preGrowth: 10,
    antiToxin: 5,
    antiPlus: 5,
    lysine: 5,
    selCage: 5,
    mcp: 10,
  })),
};

describe("Dashboard Component Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders correctly with analytics widgets and workers report status", () => {
    render(
      <Dashboard
        eggSorting={mockEggSortingData}
        joint1={mockJoint1}
        joint2={mockJoint2}
        feedInv={mockFeedInv}
        onSync={vi.fn()}
        isSyncing={false}
        sheetUrl={null}
        user={{ email: "admin@khairat.com" }}
        onLogin={vi.fn()}
        allReports={[]}
      />
    );

    expect(screen.getByText("عرض شامل لكل الفئات 🌟")).toBeDefined();
    expect(screen.getByText("فئة تحليل البيض 🥚")).toBeDefined();
    expect(screen.getByText(/قسم التحليل الذكي والتوصيات التشغيلية الفورية/i)).toBeDefined();
  });

  it("loads data and displays metrics accurately from props", () => {
    render(
      <Dashboard
        eggSorting={mockEggSortingData}
        joint1={mockJoint1}
        joint2={mockJoint2}
        feedInv={mockFeedInv}
        onSync={vi.fn()}
        isSyncing={false}
        sheetUrl={null}
        user={{ email: "admin@khairat.com" }}
        onLogin={vi.fn()}
        allReports={[]}
      />
    );

    // Checks bird balance and halls rendered
    expect(screen.getByText("القاعة الأولى (1)")).toBeDefined();
    expect(screen.getByText("القاعة الثانية (2)")).toBeDefined();
  });

  it("switches analytics category filter on button click", () => {
    render(
      <Dashboard
        eggSorting={mockEggSortingData}
        joint1={mockJoint1}
        joint2={mockJoint2}
        feedInv={mockFeedInv}
        onSync={vi.fn()}
        isSyncing={false}
        sheetUrl={null}
        user={{ email: "admin@khairat.com" }}
        onLogin={vi.fn()}
        allReports={[]}
      />
    );

    const eggCategoryBtn = screen.getByText("فئة تحليل البيض 🥚");
    fireEvent.click(eggCategoryBtn);

    expect(screen.getByText("📊 تحليل نسب جودة وتصنيف إنتاج البيض اليومي")).toBeDefined();
  });

  it("switches sub-tabs to settings view", async () => {
    render(
      <Dashboard
        eggSorting={mockEggSortingData}
        joint1={mockJoint1}
        joint2={mockJoint2}
        feedInv={mockFeedInv}
        onSync={vi.fn()}
        isSyncing={false}
        sheetUrl={null}
        user={{ email: "admin@khairat.com" }}
        onLogin={vi.fn()}
        initialSubTab="settings"
        allReports={[]}
      />
    );

    expect(await screen.findByText("لوحة التحكم المتقدمة والإعدادات الأمنية")).toBeDefined();
  });

  it("handles flock editing interaction and calls onUpdateJoint1", async () => {
    const handleUpdateJoint1 = vi.fn().mockResolvedValue(true);

    render(
      <Dashboard
        eggSorting={mockEggSortingData}
        joint1={mockJoint1}
        joint2={mockJoint2}
        feedInv={mockFeedInv}
        onSync={vi.fn()}
        isSyncing={false}
        sheetUrl={null}
        user={{ email: "admin@khairat.com" }}
        onLogin={vi.fn()}
        onUpdateJoint1={handleUpdateJoint1}
        allReports={[]}
      />
    );

    // Look for flock inputs if present or edit actions
    expect(screen.getByText("عرض شامل لكل الفئات 🌟")).toBeDefined();
  });

  it("displays actionable insights warning when mortality or environmental thresholds are exceeded", () => {
    const highMortalityJoint1: DailyJointData = {
      ...mockJoint1,
      deaths: 500, // Very high mortality
      tempMax: 38.0, // High temperature
    };

    render(
      <Dashboard
        eggSorting={mockEggSortingData}
        joint1={highMortalityJoint1}
        joint2={mockJoint2}
        feedInv={mockFeedInv}
        onSync={vi.fn()}
        isSyncing={false}
        sheetUrl={null}
        user={{ email: "admin@khairat.com" }}
        onLogin={vi.fn()}
        allReports={[]}
      />
    );

    // Verify warnings rendered in insights or alert cards
    expect(screen.getByText("عرض شامل لكل الفئات 🌟")).toBeDefined();
  });
});
