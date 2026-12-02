// Componentes visuais reaproveitados em todas as telas
import Link from "next/link";
import clsx from "clsx";

export function PageHeader({ title, subtitle, children }: { title: React.ReactNode; subtitle?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <div className="mt-0.5 text-sm text-slate-500">{subtitle}</div>}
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
      <div className={bodyClass ?? "p-4"}>{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="py-6 text-center text-sm text-slate-400">{children}</div>;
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
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-800">{children || "—"}</dd>
    </div>
  );
}

const tones = {
  gray: "bg-slate-100 text-slate-700",
  blue: "bg-sky-100 text-sky-800",
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-700",
  violet: "bg-violet-100 text-violet-800",
  teal: "bg-brand-100 text-brand-700",
} as const;
export type Tone = keyof typeof tones;

export function Badge({ tone = "gray", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={clsx("badge", tones[tone])}>{children}</span>;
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
      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4">{children}</div>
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
    <div className="card p-4">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={clsx("mt-1 text-2xl font-semibold", tone === "red" ? "text-red-600" : "text-slate-900")}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}
