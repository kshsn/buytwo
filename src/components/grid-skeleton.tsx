export function GridSkeleton() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="جارٍ التحميل">
      {Array.from({ length: 8 }, (_, i) => (
        <li key={i} className="h-72 animate-pulse rounded border border-line bg-white" />
      ))}
    </ul>
  );
}
