// Componentes visuais reaproveitados em todas as telas
import Link from "next/link";
import clsx from "clsx";

export function PageHeader({ title, subtitle, children }: { title: React.ReactNode; subtitle?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-slate-500">{subtitle}</div>}
      </div>
      <div className="no-print flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Card({ title, actions, children, className, bodyClass }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={clsx("card", className)}>
      {(title || actions) && (
        <div className="card-header">
          <h2 className="card-title">{title}</h2>
          <div className="no-print flex items-center gap-2">{actions}</div>
        </div>
      )}
      <div className={bodyClass ?? "px-5 pb-5 pt-3"}>{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="py-8 text-center text-sm text-slate-400">{children}</div>;
}

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

export function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink">{children || "—"}</dd>
    </div>
  );
}

// Etiquetas suaves com um ponto de cor: a cor identifica, o texto continua legível
const tones = {
  gray: "bg-slate-100 text-slate-700 [--dot:var(--color-slate-400)]",
  blue: "bg-sky-50 text-sky-800 [--dot:var(--color-sky-500)]",
  green: "bg-emerald-50 text-emerald-800 [--dot:var(--color-emerald-500)]",
  amber: "bg-amber-50 text-amber-800 [--dot:var(--color-amber-500)]",
  red: "bg-red-50 text-red-700 [--dot:var(--color-red-500)]",
  violet: "bg-violet-50 text-violet-800 [--dot:var(--color-violet-500)]",
  teal: "bg-brand-50 text-brand-700 [--dot:var(--color-brand-500)]",
} as const;
export type Tone = keyof typeof tones;

export function Badge({ tone = "gray", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={clsx("badge", tones[tone])}>
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--dot)]" />
      {children}
    </span>
  );
}

export const stageTone: Record<string, Tone> = { NEW: "gray", QUALIFIED: "blue", INSPECTION: "violet", DATA_COLLECTION: "violet", PROPOSAL: "amber", NEGOTIATION: "amber", WON: "green", LOST: "red" };
export const priorityTone: Record<string, Tone> = { LOW: "gray", MEDIUM: "blue", HIGH: "amber", URGENT: "red" };
export const accountTone: Record<string, Tone> = { PROSPECT: "blue", CUSTOMER: "green", PARTNER: "violet" };
export const ticketTone: Record<string, Tone> = { OPEN: "red", IN_PROGRESS: "amber", WAITING: "gray", RESOLVED: "green", CLOSED: "gray" };
export const quoteTone: Record<string, Tone> = { DRAFT: "gray", SENT: "blue", ACCEPTED: "green", REJECTED: "red", SUPERSEDED: "gray" };
export const activityTone: Record<string, Tone> = { PLANNED: "blue", DONE: "green", CANCELLED: "gray" };

/** Bloco recolhível usado para formulários inline (novo/editar) sem precisar de outra página */
export function Collapsible({ label, children, className, buttonClass = "btn-secondary" }: { label: React.ReactNode; children: React.ReactNode; className?: string; buttonClass?: string }) {
  return (
    <details className={clsx("group", className)}>
      <summary className={clsx(buttonClass, "list-none [&::-webkit-details-marker]:hidden")}>{label}</summary>
      <div className="mt-3 rounded-xl border border-line bg-canvas p-4">{children}</div>
    </details>
  );
}

export function LinkButton({ href, children, variant = "secondary" }: { href: string; children: React.ReactNode; variant?: "primary" | "secondary" | "ghost" }) {
  return (
    <Link href={href} className={`btn-${variant}`}>
      {children}
    </Link>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "red" | "default" }) {
  return (
    <div className="card px-5 py-4">
      <div className="text-[13px] font-medium text-slate-500">{label}</div>
      <div className={clsx("mt-1.5 text-2xl font-bold tracking-tight", tone === "red" ? "text-it-red" : "text-ink")}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}

/** Faixa única de indicadores (painel): uma leitura só, separada por divisórias, em vez de vários cartões iguais */
export function StatStrip({ items }: { items: { label: string; value: React.ReactNode; href?: string; tone?: "red" | "default" }[] }) {
  return (
    <div className="card grid grid-cols-2 divide-line overflow-hidden sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
      {items.map((it) => {
        const body = (
          <>
            <div className="text-[13px] font-medium text-slate-500">{it.label}</div>
            <div className={clsx("mt-2 text-2xl font-bold tracking-tight lg:text-3xl", it.tone === "red" ? "text-it-red" : "text-ink")}>{it.value}</div>
          </>
        );
        return it.href ? (
          <Link key={it.label} href={it.href} className="block border-b border-line px-5 py-5 transition-colors hover:bg-canvas lg:border-b-0">{body}</Link>
        ) : (
          <div key={it.label} className="border-b border-line px-5 py-5 lg:border-b-0">{body}</div>
        );
      })}
    </div>
  );
}
