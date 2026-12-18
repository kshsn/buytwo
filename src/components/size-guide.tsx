import { AGE_RANGES } from "@/lib/age-ranges";
import { getCategory } from "@/lib/categories";

interface SizeGuideProps {
  category: string;
}

const MEN = [
  { size: "S", bust: "90–96 سم", waist: "76–82 سم" },
  { size: "M", bust: "98–104 سم", waist: "84–90 سم" },
  { size: "L", bust: "106–112 سم", waist: "92–98 سم" },
  { size: "XL", bust: "114–120 سم", waist: "100–106 سم" },
];

const WOMEN = [
  { size: "S", bust: "82–86 سم", waist: "62–66 سم" },
  { size: "M", bust: "88–92 سم", waist: "68–72 سم" },
  { size: "L", bust: "94–98 سم", waist: "74–78 سم" },
  { size: "XL", bust: "100–104 سم", waist: "80–84 سم" },
];

// Approximate reference only; shops' own charts differ slightly.
export function SizeGuide({ category }: SizeGuideProps) {
  const guide = getCategory(category)?.guide ?? null;
  if (!guide) return null; // shoes, bags, beauty, home... have no size table
  const kids = guide === "kids";
  return (
    <section aria-labelledby="guide" className="rounded border border-line bg-white p-4">
      <h2 id="guide" className="mb-2 font-bold">دليل المقاسات (تقريبي)</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-start">
            <th className="py-1 text-start">{kids ? "العمر" : "المقاس"}</th>
            <th className="py-1 text-start">{kids ? "الطول" : "الصدر"}</th>
            {!kids && <th className="py-1 text-start">الخصر</th>}
          </tr>
        </thead>
        <tbody>
          {kids
            ? AGE_RANGES.map((a) => (
                <tr key={a.id} className="border-b border-line last:border-0">
                  <td className="py-1">{a.label}</td>
                  <td className="py-1">{a.height}</td>
                </tr>
              ))
            : (guide === "men" ? MEN : WOMEN).map((w) => (
                <tr key={w.size} className="border-b border-line last:border-0">
                  <td className="py-1">{w.size}</td>
                  <td className="py-1">{w.bust}</td>
                  <td className="py-1">{w.waist}</td>
                </tr>
              ))}
        </tbody>
      </table>
    </section>
  );
}
