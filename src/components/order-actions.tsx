"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface OrderActionsProps {
  orderId: string;
  next: string | null;
  nextLabel: string | null;
  canReturn: boolean;
}

export function OrderActions({ orderId, next, nextLabel, canReturn }: OrderActionsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function call(path: string, body?: object) {
    if (busy) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data: { pastPolicy?: boolean } = await res.json().catch(() => ({}));
      if (!res.ok) setMsg("تعذّر الحفظ، لم يتغيّر شيء.");
      else {
        if (data.pastPolicy) setMsg("تنبيه: انقضت مدة الإرجاع (10 أيام).");
        router.refresh();
      }
    } catch {
      setMsg("تعذّر الاتصال، لم يتغيّر شيء.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {next && nextLabel && (
        <button type="button" disabled={busy} onClick={() => call("status", { status: next })} className="rounded bg-brand px-4 py-2 font-bold text-white disabled:opacity-60">
          {nextLabel}
        </button>
      )}
      {canReturn && (
        <button type="button" disabled={busy} onClick={() => call("return")} className="rounded border border-line px-4 py-2 font-bold disabled:opacity-60">
          تسجيل طلب إرجاع (أجرة شحن الإرجاع على العميل)
        </button>
      )}
      {msg && <p role="alert" className="text-sm text-brand-dark">{msg}</p>}
    </div>
  );
}
