import Link from "next/link";

interface PaginationProps {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}

export function Pagination({ page, pages, hrefFor }: PaginationProps) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => Math.abs(n - page) <= 2 || n === 1 || n === pages);
  return (
    <nav aria-label="الصفحات" className="mt-6 flex flex-wrap justify-center gap-2">
      {nums.map((n) => (
        <Link
          key={n}
          href={hrefFor(n)}
          aria-current={n === page ? "page" : undefined}
          className={`plain flex h-11 min-w-11 items-center justify-center rounded-full border px-3 ${n === page ? "border-brand bg-brand text-white shadow-md shadow-brand/30" : "border-line bg-white"}`}
        >
          {n}
        </Link>
      ))}
    </nav>
  );
}
