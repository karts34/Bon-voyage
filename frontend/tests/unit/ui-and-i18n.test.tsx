import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { formatDuration, formatINR } from "@/lib/api";
import { formatLocalizedDate, translate } from "@/lib/i18n";
import { DataStatusBadge } from "@/components/ui/Surface";

describe("BON VOYAGE Formatting & i18n", () => {
  it("formats INR currency cleanly", () => {
    expect(formatINR(180)).toContain("180");
    expect(formatINR(2500)).toContain("2,500");
  });

  it("formats duration minutes cleanly", () => {
    expect(formatDuration(330)).toBe("5h 30m");
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(120)).toBe("2h");
  });

  it("supports English, Tamil, and Hindi translations", () => {
    expect(translate("en", "hero_headline")).toBe("One Journey. Every Possibility.");
    expect(translate("ta", "hero_headline")).toContain("ஒரு பயணம்");
    expect(translate("hi", "hero_headline")).toContain("एक यात्रा");
    expect(formatLocalizedDate("2026-12-20", "en")).toContain("2026");
  });
});

describe("DataStatusBadge", () => {
  it("renders honest labels for every data status", () => {
    const { rerender } = render(<DataStatusBadge status="DEMONSTRATION" />);
    expect(screen.getByText("Demonstration Data")).toBeTruthy();

    rerender(<DataStatusBadge status="ESTIMATED" />);
    expect(screen.getByText("Estimated Data")).toBeTruthy();

    rerender(<DataStatusBadge status="UNAVAILABLE" />);
    expect(screen.getByText("Unavailable")).toBeTruthy();

    rerender(<DataStatusBadge status="LIVE_VERIFIED" />);
    expect(screen.getByText("Live Verified")).toBeTruthy();
  });
});
