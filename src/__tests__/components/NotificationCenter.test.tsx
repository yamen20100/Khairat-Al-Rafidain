import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { NotificationCenter } from "../../components/NotificationCenter";
import { AppNotification } from "../../lib/db";

// Mock DB functions
vi.mock("../../lib/db", async () => {
  const actual = await vi.importActual("../../lib/db");
  return {
    ...actual,
    markNotificationAsReadInDb: vi.fn().mockResolvedValue(true),
    markAllNotificationsAsReadInDb: vi.fn().mockResolvedValue(true),
    clearAllNotificationsInDb: vi.fn().mockResolvedValue(true),
  };
});

import {
  markNotificationAsReadInDb,
  markAllNotificationsAsReadInDb,
  clearAllNotificationsInDb,
} from "../../lib/db";

const mockNotifications: AppNotification[] = [
  {
    id: "notif_1",
    title: "تنبيه حرارة عالي القاعة 1",
    message: "وصلت درجة الحرارة إلى 32.5 درجة مئوية",
    type: "emergency",
    category: "joint",
    priority: "urgent",
    read: false,
    timestamp: "10:00 AM",
    createdAt: Date.now() - 10000,
    hall: "القاعة 1",
    actionTab: "daily_reports",
  },
  {
    id: "notif_2",
    title: "تم تسليم تقرير فرز البيض",
    message: "قام فني الفرز بتسجيل تقرير جديد",
    type: "worker_entry",
    category: "egg",
    priority: "normal",
    read: true,
    timestamp: "09:00 AM",
    createdAt: Date.now() - 3600000,
    role: "فني الفرز",
  },
  {
    id: "notif_3",
    title: "تحذير الأمان الحيوي",
    message: "تم تجاوز نسبة الهلاكات اليومية",
    type: "biosecurity",
    category: "joint",
    priority: "high",
    read: false,
    timestamp: "08:00 AM",
    createdAt: Date.now() - 7200000,
  },
];

describe("NotificationCenter Component Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders notification header and statistics cards", () => {
    render(
      <NotificationCenter
        notifications={mockNotifications}
        onNavigateToTab={vi.fn()}
      />
    );

    expect(screen.getByText("مركز الإشعارات والتنبيهات المباشرة")).toBeDefined();
    expect(screen.getByText("إجمالي السجل")).toBeDefined();
    expect(screen.getAllByText("3").length).toBeGreaterThan(0); // Total count
    expect(screen.getAllByText("2").length).toBeGreaterThan(0); // Unread count
  });

  it("filters notifications by active filter tab", () => {
    render(
      <NotificationCenter
        notifications={mockNotifications}
        onNavigateToTab={vi.fn()}
      />
    );

    // Initial state shows all 3
    expect(screen.getByText("تنبيه حرارة عالي القاعة 1")).toBeDefined();
    expect(screen.getByText("تم تسليم تقرير فرز البيض")).toBeDefined();

    // Filter by Emergency
    const emergencyFilterBtn = screen.getByRole("tab", { name: /تصفية حسب الطوارئ/i });
    fireEvent.click(emergencyFilterBtn);

    expect(screen.getByText("تنبيه حرارة عالي القاعة 1")).toBeDefined();
    expect(screen.queryByText("تم تسليم تقرير فرز البيض")).toBeNull();
  });

  it("searches notifications by query", () => {
    render(
      <NotificationCenter
        notifications={mockNotifications}
        onNavigateToTab={vi.fn()}
      />
    );

    const searchInput = screen.getByPlaceholderText("البحث في الإشعارات والتنبيهات...");
    fireEvent.change(searchInput, { target: { value: "حرارة" } });

    expect(screen.getByText("تنبيه حرارة عالي القاعة 1")).toBeDefined();
    expect(screen.queryByText("تم تسليم تقرير فرز البيض")).toBeNull();
  });

  it("marks single notification as read on button click", async () => {
    const handleRefresh = vi.fn();
    render(
      <NotificationCenter
        notifications={mockNotifications}
        onNavigateToTab={vi.fn()}
        onRefresh={handleRefresh}
      />
    );

    const markReadBtns = screen.getAllByTitle("تحديد هذا الإشعار كمقروء");
    fireEvent.click(markReadBtns[0]);

    await waitFor(() => {
      expect(markNotificationAsReadInDb).toHaveBeenCalledWith("notif_1", true);
    });
  });

  it("marks all notifications as read when header button is clicked", async () => {
    const handleRefresh = vi.fn();
    render(
      <NotificationCenter
        notifications={mockNotifications}
        onNavigateToTab={vi.fn()}
        onRefresh={handleRefresh}
      />
    );

    const markAllReadBtn = screen.getByRole("button", { name: /تحديد الكل كُمقروء/i });
    fireEvent.click(markAllReadBtn);

    await waitFor(() => {
      expect(markAllNotificationsAsReadInDb).toHaveBeenCalledTimes(1);
      expect(handleRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it("opens clear confirmation modal and clears all notifications on confirm", async () => {
    const handleRefresh = vi.fn();
    render(
      <NotificationCenter
        notifications={mockNotifications}
        onNavigateToTab={vi.fn()}
        onRefresh={handleRefresh}
      />
    );

    const clearBtn = screen.getByRole("button", { name: /تفريغ السجل/i });
    fireEvent.click(clearBtn);

    // Modal opens
    expect(screen.getByText("تأكيد مسح وتفريغ سجل الإشعارات")).toBeDefined();

    const confirmClearBtn = screen.getByRole("button", { name: /نعم، تفريغ السجل نهائياً/i });
    fireEvent.click(confirmClearBtn);

    await waitFor(() => {
      expect(clearAllNotificationsInDb).toHaveBeenCalledTimes(1);
      expect(handleRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it("navigates to tab when action button is clicked", () => {
    const handleNavigate = vi.fn();
    render(
      <NotificationCenter
        notifications={mockNotifications}
        onNavigateToTab={handleNavigate}
      />
    );

    const jumpBtn = screen.getByRole("button", { name: /الانتقال للقسم/i });
    fireEvent.click(jumpBtn);

    expect(markNotificationAsReadInDb).toHaveBeenCalledWith("notif_1");
    expect(handleNavigate).toHaveBeenCalledWith("daily_reports");
  });
});
