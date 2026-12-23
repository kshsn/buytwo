// Google Ads "WhatsApp order" conversion (public tag id + label, not secrets).
export const ADS_ORDER_CONVERSION = "AW-768676181/8ajDCNj0o9MdENWixO4C";

type Gtag = (command: "event", name: string, params: Record<string, unknown>) => void;

// Reports an order to Google Ads, then runs `done` (once). Never blocks the order:
// if the tag is missing (ad blocker, admin page) or slow, `done` still runs.
export function reportOrderConversion(done: () => void, win: { gtag?: Gtag } = window as unknown as { gtag?: Gtag }, waitMs = 700) {
  let called = false;
  const finish = () => {
    if (called) return;
    called = true;
    done();
  };
  if (typeof win.gtag !== "function") return finish();
  try {
    win.gtag("event", "conversion", { send_to: ADS_ORDER_CONVERSION, value: 1, currency: "USD", event_callback: finish });
  } catch {
    return finish();
  }
  setTimeout(finish, waitMs);
}
