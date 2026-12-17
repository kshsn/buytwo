import { Suspense } from "react";
import { connection } from "next/server";

async function Days() {
  await connection();
  const n = Number(process.env.RETURN_DAYS);
  return <>{Number.isInteger(n) && n > 0 ? n : 10}</>;
}

export function ReturnPolicy() {
  return (
    <p>
      إرجاع خلال <Suspense fallback="10"><Days /></Suspense> أيام، وأجرة شحن الإرجاع على العميل
    </p>
  );
}
