"use client";

import Link from "next/link";

// Tela de erro dentro do sistema (somente italiano). Em produção o Next.js esconde a mensagem real; mostramos um texto neutro.
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const forbidden = error.message?.includes("FORBIDDEN");
  return (
    <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
      <h1 className="mb-2 text-lg font-semibold">{forbidden ? "Accesso non consentito" : "Si è verificato un errore"}</h1>
      <p className="mb-4 text-sm text-slate-500">
        {forbidden
          ? "Il tuo ruolo non consente questa operazione."
          : "Riprova; se il problema persiste contatta l'amministratore."}
        {error.digest && <span className="mt-2 block font-mono text-xs">{error.digest}</span>}
      </p>
      <div className="flex justify-center gap-2">
        <button onClick={reset} className="btn-secondary">↻</button>
        <Link href="/" className="btn-primary">Dashboard</Link>
      </div>
    </div>
  );
}
