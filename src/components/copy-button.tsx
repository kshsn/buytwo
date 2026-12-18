"use client";

import { useState } from "react";

interface CopyButtonProps {
  value: string;
}

export function CopyButton({ value }: CopyButtonProps) {
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      setDone(false); // clipboard blocked: the number stays visible to copy by hand
    }
  }

  return (
    <button type="button" onClick={copy} className="rounded bg-brand px-4 font-bold text-white" aria-label="نسخ رقم المحفظة">
      {done ? "تم النسخ ✓" : "نسخ الرقم"}
    </button>
  );
}
