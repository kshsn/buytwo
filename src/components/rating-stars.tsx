interface RatingStarsProps {
  rating: number; // 0-5
  count: number | null;
}

// static class names (no inline styles): the filled share in steps of half a star
const FILL = ["w-0", "w-[10%]", "w-[20%]", "w-[30%]", "w-[40%]", "w-[50%]", "w-[60%]", "w-[70%]", "w-[80%]", "w-[90%]", "w-full"];

export function RatingStars({ rating, count }: RatingStarsProps) {
  const fill = FILL[Math.max(0, Math.min(10, Math.round(rating * 2)))];
  return (
    <p className="flex items-center gap-2 text-sm" aria-label={`التقييم ${rating} من 5`}>
      <span aria-hidden="true" className="relative inline-block text-lg leading-none text-line">
        ★★★★★
        <span className={`absolute inset-y-0 start-0 overflow-hidden whitespace-nowrap text-amber-500 ${fill}`}>★★★★★</span>
      </span>
      <strong>{rating.toFixed(1)}</strong>
      {count !== null && count > 0 && <span className="text-muted">({count} تقييم)</span>}
    </p>
  );
}
