interface PageHeroProps {
  title: string;
  subtitle?: string;
}

// Navy-indigo banner with a soft glow at the top of every category / collection / search page.
export function PageHero({ title, subtitle }: PageHeroProps) {
  return (
    <header className="mb-5 rounded-3xl bg-[radial-gradient(circle_at_15%_30%,#6d4bd8_0,transparent_45%),radial-gradient(circle_at_90%_80%,#2b6fe0_0,transparent_45%),linear-gradient(135deg,#0d0b2e,#1c1757_60%,#2a1f7a)] px-6 py-6 text-white shadow-lg shadow-indigo-900/20">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-white/75">{subtitle}</p>}
    </header>
  );
}
