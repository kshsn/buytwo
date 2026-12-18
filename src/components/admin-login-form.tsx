"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Phase = "idle" | "sending" | "invalid" | "blocked" | "error";

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (phase === "sending") return;
    setPhase("sending");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) return router.replace("/admin");
      setPhase(res.status === 429 ? "blocked" : res.status === 401 ? "invalid" : "error");
    } catch {
      setPhase("error");
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 rounded border border-line bg-white p-5">
      <h1 className="text-xl font-bold">دخول المشرف</h1>
      <label className="block text-sm">اسم المستخدم
        <input required value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" dir="ltr" className="mt-1 w-full rounded border border-line p-2" />
      </label>
      <label className="block text-sm">كلمة المرور
        <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" dir="ltr" className="mt-1 w-full rounded border border-line p-2" />
      </label>
      {phase === "invalid" && <p role="alert" className="text-sm text-brand-dark">بيانات الدخول غير صحيحة.</p>}
      {phase === "blocked" && <p role="alert" className="text-sm text-brand-dark">محاولات كثيرة. حاول بعد 15 دقيقة.</p>}
      {phase === "error" && <p role="alert" className="text-sm text-brand-dark">تعذّر الاتصال، حاول مرة أخرى.</p>}
      <button type="submit" disabled={phase === "sending"} className="w-full rounded bg-brand px-4 py-2 font-bold text-white disabled:opacity-60">
        {phase === "sending" ? "جارٍ الدخول…" : "دخول"}
      </button>
    </form>
  );
}
