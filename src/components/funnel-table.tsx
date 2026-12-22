import type { FunnelRow } from "@/server/track";

interface FunnelTableProps {
  rows: FunnelRow[];
}

const STEPS: { key: keyof Omit<FunnelRow, "label">; label: string }[] = [
  { key: "visitors", label: "زوّار" },
  { key: "scrolled", label: "تصفّحوا (نصف الصفحة)" },
  { key: "product", label: "فتحوا منتجًا" },
  { key: "added", label: "أضافوا للسلة" },
  { key: "cart", label: "فتحوا السلة" },
  { key: "formStarted", label: "بدؤوا النموذج" },
  { key: "tried", label: "ضغطوا إرسال" },
  { key: "ordered", label: "أرسلوا الطلب" },
];

// One row per ad: how many distinct visitors reached each step, and the share of all visitors.
export function FunnelTable({ rows }: FunnelTableProps) {
  if (rows.length === 0) return <p className="text-muted">لا توجد زيارات مسجّلة بعد.</p>;
  return (
    <div className="overflow-x-auto rounded border border-line bg-white">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-line text-start">
            <th scope="col" className="p-2 text-start">الإعلان</th>
            {STEPS.map((s) => <th key={s.key} scope="col" className="p-2 text-start font-bold">{s.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-line last:border-0">
              <th scope="row" className="p-2 text-start font-bold">{r.label}</th>
              {STEPS.map((s) => (
                <td key={s.key} className="p-2">
                  {r[s.key]}
                  {s.key !== "visitors" && r.visitors > 0 && <span className="text-muted"> ({Math.round((r[s.key] / r.visitors) * 100)}٪)</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
