import { AGE_RANGES } from "@/lib/age-ranges";

interface SizeGuideProps {
  category: string;
}

const WOMEN = [
  { size: "S", bust: "82–86 سم", waist: "62–66 سم" },
  { size: "M", bust: "88–92 سم", waist: "68–72 سم" },
  { size: "L", bust: "94–98 سم", waist: "74–78 سم" },
  { size: "XL", bust: "100–104 سم", waist: "80–84 سم" },
];

// Approximate reference only; shops' own charts differ slightly.
export function SizeGuide({ category }: SizeGuideProps) {
  const kids = category === "kids";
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
            : WOMEN.map((w) => (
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
