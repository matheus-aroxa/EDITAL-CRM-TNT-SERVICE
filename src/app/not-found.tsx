import Link from "next/link";
import { getDict } from "@/i18n";

// Pagina mostrata quando l'indirizzo non esiste o il record è stato eliminato (sistema solo in italiano, scopo 2.6)
export default async function NotFound() {
  const { t } = await getDict();
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <div className="text-5xl font-semibold text-slate-300">404</div>
      <h1 className="mt-3 text-xl font-semibold">{t.app.notFound}</h1>
      <p className="mt-2 text-sm text-slate-500">{t.app.notFoundText}</p>
      <Link href="/" className="btn-primary mt-6 inline-flex">{t.app.backHome}</Link>
    </div>
  );
}
