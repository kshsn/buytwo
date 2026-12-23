import { describe, expect, it, vi } from "vitest";
import { ADS_ORDER_CONVERSION, reportOrderConversion } from "./ads-conversion";

describe("reportOrderConversion", () => {
  it("runs done right away when the Google tag is not loaded", () => {
    const done = vi.fn();
    reportOrderConversion(done, {});
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("sends the order conversion with the WhatsApp order label", () => {
    const gtag = vi.fn();
    reportOrderConversion(() => {}, { gtag });
    expect(gtag).toHaveBeenCalledWith("event", "conversion", expect.objectContaining({ send_to: ADS_ORDER_CONVERSION }));
  });

  it("runs done once when the tag calls back", () => {
    const done = vi.fn();
    const gtag = vi.fn((_c: string, _n: string, p: Record<string, unknown>) => (p.event_callback as () => void)());
    reportOrderConversion(done, { gtag });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("runs done after the wait when the tag never calls back", () => {
    vi.useFakeTimers();
    const done = vi.fn();
    reportOrderConversion(done, { gtag: vi.fn() }, 700);
    vi.advanceTimersByTime(700);
    expect(done).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("runs done when the tag throws", () => {
    const done = vi.fn();
    reportOrderConversion(done, { gtag: () => { throw new Error("boom"); } });
    expect(done).toHaveBeenCalledTimes(1);
  });
});
