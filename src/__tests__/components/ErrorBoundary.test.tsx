import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ErrorBoundary } from "../../components/ErrorBoundary";
import { ErrorHandler } from "../../lib/errorHandler";

// Component that throws error conditionally
const ThrowingComponent = ({ shouldThrow }: { shouldThrow?: boolean }) => {
  if (shouldThrow) {
    throw new Error("Test error message for ErrorBoundary");
  }
  return <div>محتوى المكون الطبيعي</div>;
};

describe("ErrorBoundary Component Suite", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    vi.clearAllMocks();
  });

  it("renders children when no error occurs", () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByText("محتوى المكون الطبيعي")).toBeDefined();
  });

  it("catches errors and renders default fallback UI when child throws", () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText("تعذر تحميل هذه اللوحة بشكل صحيح")).toBeDefined();
    expect(screen.queryByText("محتوى المكون الطبيعي")).toBeNull();
  });

  it("renders custom fallback UI when fallback prop is provided", () => {
    render(
      <ErrorBoundary fallback={<div data-testid="custom-fallback">واجهة خطأ مخصصة</div>}>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByTestId("custom-fallback")).toBeDefined();
    expect(screen.getByText("واجهة خطأ مخصصة")).toBeDefined();
  });

  it("logs errors via ErrorHandler when an error is caught", () => {
    const handleSpy = vi.spyOn(ErrorHandler, "handle");

    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(handleSpy).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        context: "ErrorBoundary",
        severity: "critical",
      })
    );
  });

  it("resets error boundary state on retry button click", () => {
    const TestContainer = () => {
      const [shouldThrow, setShouldThrow] = React.useState(true);
      return (
        <div>
          <button onClick={() => setShouldThrow(false)}>إصلاح الخطأ</button>
          <ErrorBoundary>
            <ThrowingComponent shouldThrow={shouldThrow} />
          </ErrorBoundary>
        </div>
      );
    };

    render(<TestContainer />);

    expect(screen.getByText("تعذر تحميل هذه اللوحة بشكل صحيح")).toBeDefined();

    fireEvent.click(screen.getByText("إصلاح الخطأ"));

    const retryBtn = screen.getByText(/إعادة المحاولة والتحديث/i);
    fireEvent.click(retryBtn);

    expect(screen.getByText("محتوى المكون الطبيعي")).toBeDefined();
  });
});
