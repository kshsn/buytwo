"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { MenuCategory } from "@/server/menu";
import { MenuCircles } from "./menu-circles";

type State = { status: "idle" } | { status: "loading" } | { status: "error" } | { status: "ready"; data: MenuCategory[] };

// "الأقسام" button that opens a full-width panel: category list on one side, round shortcuts
// of the chosen category on the other. Opens on click or tap; Esc, the dimmed area or the button closes it.
export function CategoryMenu() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>({ status: "idle" });
  const [active, setActive] = useState(0);

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/menu");
      if (!res.ok) throw new Error("menu");
      setState({ status: "ready", data: (await res.json()) as MenuCategory[] });
    } catch {
      setState({ status: "error" });
    }
  }, []);

  const show = () => {
    setOpen(true);
    if (state.status === "idle") void load();
  };
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const data = state.status === "ready" ? state.data : [];
  const current = data[active];

  return (
    <div className="contents">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mega-menu"
        onClick={() => (open ? close() : show())}
        className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap px-3 font-bold"
      >
        الأقسام <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <>
          <button type="button" aria-label="إغلاق القائمة" onClick={close} className="drop-in absolute inset-x-0 top-full z-40 h-screen cursor-default bg-black/50 backdrop-blur-sm" tabIndex={-1} />
          <div id="mega-menu" className="drop-in absolute inset-x-0 top-full z-50 max-h-[75vh] overflow-y-auto border-t-4 border-brand bg-white text-ink shadow-2xl">
            <div className="mx-auto flex max-w-6xl">
              <ul className="w-40 shrink-0 border-e border-line bg-page py-2 sm:w-72" aria-label="الأقسام">
                {data.map((c, i) => (
                  <li key={c.slug}>
                    <Link
                      href={`/category/${c.slug}`}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onClick={(e) => {
                        if (i !== active) { e.preventDefault(); setActive(i); } else close();
                      }}
                      className={`plain flex min-h-12 items-center justify-between px-5 text-sm font-bold transition-all duration-200 sm:text-base ${i === active ? "border-s-4 border-brand bg-white text-brand ps-4" : "border-s-4 border-transparent hover:bg-white hover:text-brand"}`}
                    >
                      {c.name} <span aria-hidden="true">‹</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="min-w-0 flex-1 bg-gradient-to-br from-white to-brand-tint/50 p-5 sm:p-8">
                {state.status === "loading" && <p className="text-sm text-muted">جارٍ التحميل...</p>}
                {state.status === "error" && (
                  <p className="text-sm">تعذّر تحميل الأقسام.{" "}
                    <button type="button" onClick={() => void load()} className="inline font-bold text-brand underline">إعادة المحاولة</button>
                  </p>
                )}
                {current && <MenuCircles key={current.slug} category={current} onNavigate={close} />}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
