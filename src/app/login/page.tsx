import { getDict } from "@/i18n";
import { BrandLogo, TricolorMark } from "@/components/brand";
import LoginForm from "./form";

// Login em tela dividida: à esquerda a marca, à direita o formulário. No celular, só o formulário.
export default async function LoginPage() {
  const { t } = await getDict();
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        {/* brilho suave na cor do selo, sem gradiente chapado */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-[520px] w-[520px] rounded-full bg-brand-500/40 blur-[120px]" />
        <div className="relative flex items-center gap-3">
          <BrandLogo width={56} className="rounded-lg" />
          <span className="text-lg font-extrabold tracking-tight">TNT Service</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">{t.login.tagline}</h1>
          <TricolorMark className="mt-6" />
        </div>
        <p className="relative text-sm text-brand-200">{t.app.name}</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BrandLogo width={48} className="rounded-lg" />
            <span className="text-lg font-extrabold tracking-tight text-ink">TNT Service</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">{t.login.title}</h2>
          <p className="mb-8 mt-1 text-sm text-slate-500">{t.app.name}</p>
          <LoginForm t={t.login} />
        </div>
      </section>
    </div>
  );
}
