"use client";

import { useActionState } from "react";
import { login } from "@/actions/auth";
import type { Dict } from "@/i18n/it";

export default function LoginForm({ t }: { t: Dict["login"] }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label">{t.email}</label>
        <input name="email" type="email" required className="input" autoComplete="username" />
      </div>
      <div>
        <label className="label">{t.password}</label>
        <input name="password" type="password" required className="input" autoComplete="current-password" />
      </div>
      {state?.error && <p className="text-sm text-red-600">{t.invalid}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {t.submit}
      </button>
    </form>
  );
}
