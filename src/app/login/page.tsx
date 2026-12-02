import { getDict } from "@/i18n";
import LoginForm from "./form";

export default async function LoginPage() {
  const { t } = await getDict();
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-900 to-brand-600 p-4">
      <div className="card w-full max-w-sm p-6">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 text-lg font-bold text-white">C</div>
          <h1 className="text-lg font-semibold">{t.app.name}</h1>
          <p className="text-sm text-slate-500">{t.login.title}</p>
        </div>
        <LoginForm t={t.login} />
      </div>
    </div>
  );
}
