"use client";

interface ErrorProps {
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorProps) {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded border border-line bg-white p-8 text-center" role="alert">
      <h1 className="text-xl font-bold">تعذّر تحميل الصفحة</h1>
      <p className="text-muted">تأكد من اتصال الإنترنت ثم حاول مرة أخرى.</p>
      <button type="button" onClick={reset} className="rounded bg-brand px-6 py-2 font-bold text-white">إعادة المحاولة</button>
    </div>
  );
}
