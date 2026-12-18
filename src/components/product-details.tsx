interface ProductDetailsProps {
  bullets: string[];
  specs: { label: string; value: string }[];
}

export function ProductDetails({ bullets, specs }: ProductDetailsProps) {
  if (bullets.length === 0 && specs.length === 0) return null;
  return (
    <section aria-labelledby="details" className="mt-8 rounded-lg border border-line bg-white p-4">
      <h2 id="details" className="mb-3 text-xl font-bold">تفاصيل المنتج</h2>
      {specs.length > 0 && (
        <dl className="mb-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {specs.map((s) => (
            <div key={s.label} className="flex gap-2 border-b border-line pb-1">
              <dt className="w-28 shrink-0 text-muted">{s.label}</dt>
              <dd className="font-medium">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {bullets.length > 0 && (
        <ul className="list-disc space-y-1 ps-5 text-sm leading-7">
          {bullets.map((b) => <li key={b}>{b}</li>)}
        </ul>
      )}
    </section>
  );
}
