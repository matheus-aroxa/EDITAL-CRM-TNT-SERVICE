// Elementos de identidade visual TNT Service, reutilizados no menu, no login e no PDF do orçamento
import Image from "next/image";

export function BrandLogo({ width = 92, className }: { width?: number; className?: string }) {
  return <Image src="/brand/tnt-logo.png" alt="TNT Service" width={width} height={Math.round(width * 0.745)} className={className} priority />;
}

/** Onda tricolor (vermelho, branco, verde), o mesmo motivo do topo do selo */
export function TricolorWave({ className, height = 14 }: { className?: string; height?: number }) {
  return (
    <svg viewBox="0 0 240 24" preserveAspectRatio="none" className={className} style={{ height }} aria-hidden="true">
      <path d="M0 9 C60 0 120 16 240 4" fill="none" stroke="#ce2b37" strokeWidth="4" />
      <path d="M0 14 C60 5 120 21 240 9" fill="none" stroke="#ffffff" strokeWidth="4" />
      <path d="M0 19 C60 10 120 26 240 14" fill="none" stroke="#009246" strokeWidth="4" />
    </svg>
  );
}
