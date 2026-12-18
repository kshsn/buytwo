import Link from "next/link";
import { AGE_RANGES, toggleAge } from "@/lib/age-ranges";

interface AgeFilterProps {
  base: string; // e.g. /category/kids
  selected: string[];
}

// Server-rendered links: a tapped range toggles on/off and the filter lives in the URL,
// so a shared link keeps it.
export function AgeFilter({ base, selected }: AgeFilterProps) {
  return (
    <section aria-labelledby="age" className="rounded border border-line bg-white p-4">
      <h2 id="age" className="mb-2 font-bold">العمر</h2>
      <ul className="flex flex-wrap gap-2 lg:flex-col">
        {AGE_RANGES.map((a) => {
          const on = selected.includes(a.id);
          const next = toggleAge(selected, a.id);
          const href = next.length ? `${base}?ages=${next.join(",")}` : base;
          return (
            <li key={a.id}>
              <Link
                href={href}
                aria-pressed={on}
                className={`plain flex items-center gap-2 rounded border px-3 py-2 text-sm ${on ? "border-kids bg-kids text-white" : "border-line bg-kids-tint text-kids"}`}
              >
                <span aria-hidden="true">{on ? "✓" : "○"}</span>
                {a.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
