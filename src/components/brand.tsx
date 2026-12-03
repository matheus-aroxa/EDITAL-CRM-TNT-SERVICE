// Elementos de identidade visual TNT Service (menu, login e PDF do orçamento)
import Image from "next/image";

export function BrandLogo({ width = 40, className }: { width?: number; className?: string }) {
  return <Image src="/brand/tnt-logo.png" alt="TNT Service" width={width} height={Math.round(width * 0.745)} className={className} priority />;
}

/** Marca tricolor discreta: o único eco da onda do selo, usado ao lado do nome */
export function TricolorMark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${className ?? ""}`} aria-hidden="true">
      <span className="h-[3px] w-3 rounded-full bg-it-green" />
      <span className="h-[3px] w-3 rounded-full bg-slate-200" />
      <span className="h-[3px] w-3 rounded-full bg-it-red" />
    </span>
  );
}

/** Logotipo + nome do produto, usado no topo do menu */
export function BrandLockup() {
  return (
    <div className="flex items-center gap-3">
      <BrandLogo width={44} className="rounded-md" />
      <div className="leading-tight">
        <div className="text-[15px] font-extrabold tracking-tight text-ink">TNT Service</div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          CRM <TricolorMark />
        </div>
      </div>
    </div>
  );
}

/** Filete tricolor fino (cabeçalho do PDF do orçamento) */
export function TricolorRule({ className }: { className?: string }) {
  return (
    <div className={`flex h-[3px] w-full overflow-hidden rounded-full ${className ?? ""}`} aria-hidden="true">
      <span className="flex-1 bg-it-green" />
      <span className="flex-1 bg-slate-200" />
      <span className="flex-1 bg-it-red" />
    </div>
  );
}
