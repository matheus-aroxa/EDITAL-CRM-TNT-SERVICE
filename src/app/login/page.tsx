import { getDict } from "@/i18n";
import { BrandLogo, TricolorWave } from "@/components/brand";
import LoginForm from "./form";

export default async function LoginPage() {
  const { t } = await getDict();
  return (
    <div className="brand-gradient flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm overflow-hidden">
        <div className="brand-gradient flex flex-col items-center px-6 pb-4 pt-6">
          <BrandLogo width={132} className="drop-shadow-lg" />
          <TricolorWave className="mt-4 w-full" height={12} />
        </div>
        <div className="p-6">
          <div className="mb-5 text-center">
            <h1 className="text-lg font-semibold text-brand-900">{t.app.name}</h1>
            <p className="text-sm text-slate-500">{t.login.title}</p>
          </div>
          <LoginForm t={t.login} />
        </div>
      </div>
    </div>
  );
}
