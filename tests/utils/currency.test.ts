import { afterEach, describe, expect, it, vi } from "vitest";
import { convertCurrency } from "../../src/utils/currency";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("convertCurrency", () => {
  it("returns the original amount for zero or identical currencies", async () => {
    expect(await convertCurrency(0, "EGP", "USD")).toBe(0);
    expect(await convertCurrency(42, "USD", "USD")).toBe(42);
  });

  it("fetches and applies an exchange rate", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ date: "2026-01-01", base: "USD", quote: "EUR", rate: 0.8 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await convertCurrency(100, "USD", "EUR")).toBe(80);
    expect(fetchMock).toHaveBeenCalledWith("https://api.frankfurter.dev/v2/rate/USD/EUR");
  });

  it("throws a descriptive error for a failed rate request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

    await expect(convertCurrency(100, "GBP", "CAD")).rejects.toThrow(
      "Failed to fetch exchange rate: GBP → CAD"
    );
  });

  it("uses a cached rate for subsequent conversions", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ rate: 2 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await convertCurrency(10, "JPY", "UAH")).toBe(20);
    expect(await convertCurrency(15, "JPY", "UAH")).toBe(30);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
