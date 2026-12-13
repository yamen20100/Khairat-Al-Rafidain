import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import EmptyState from "../../components/common/EmptyState";
import ConfirmModal from "../../components/common/ConfirmModal";

describe("UI Components Suite", () => {
  describe("EmptyState Component", () => {
    it("renders title, description and tip accurately", () => {
      render(
        <EmptyState
          title="لا توجد بيانات متاحة"
          description="يرجى إضافة سجلات جديدة لمعاينتها هنا."
          helperTip="نصيحة: استخدم أزرار الإضافة السريعة."
        />
      );

      expect(screen.getByText("لا توجد بيانات متاحة")).toBeDefined();
      expect(screen.getByText("يرجى إضافة سجلات جديدة لمعاينتها هنا.")).toBeDefined();
      expect(screen.getByText("نصيحة: استخدم أزرار الإضافة السريعة.")).toBeDefined();
    });

    it("triggers primary action on click", () => {
      const handlePrimary = vi.fn();
      render(
        <EmptyState
          title="قائمة فارغة"
          description="تفاصيل القائمة"
          primaryAction={{
            label: "إضافة عنصر جديد",
            onClick: handlePrimary,
          }}
        />
      );

      const button = screen.getByText("إضافة عنصر جديد");
      fireEvent.click(button);
      expect(handlePrimary).toHaveBeenCalledTimes(1);
    });
  });

  describe("ConfirmModal Component", () => {
    it("does not render when isOpen is false", () => {
      const { container } = render(
        <ConfirmModal
          isOpen={false}
          onClose={() => {}}
          onConfirm={() => {}}
          title="تأكيد الحذف"
          message="هل أنت متأكد؟"
        />
      );
      expect(container.firstChild).toBeNull();
    });

    it("renders modal content and triggers handlers when open", () => {
      const handleClose = vi.fn();
      const handleConfirm = vi.fn();

      render(
        <ConfirmModal
          isOpen={true}
          onClose={handleClose}
          onConfirm={handleConfirm}
          title="تأكيد تفريغ السجل"
          message="سيتم مسح كافة البيانات المسجلة."
          confirmLabel="نعم، احذف"
          cancelLabel="إلغاء"
        />
      );

      expect(screen.getByText("تأكيد تفريغ السجل")).toBeDefined();
      expect(screen.getByText("سيتم مسح كافة البيانات المسجلة.")).toBeDefined();

      const confirmBtn = screen.getByText("نعم، احذف");
      fireEvent.click(confirmBtn);
      expect(handleConfirm).toHaveBeenCalledTimes(1);
    });
  });
});
