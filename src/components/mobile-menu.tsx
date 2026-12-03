"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

// Menu lateral em telas pequenas (escopo 4.2: uso no celular). Fecha sozinho ao trocar de página.
export default function MobileMenu({ children, label }: { children: React.ReactNode; label: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);

  return (
    <>
      <button className="rounded-md p-1.5 text-white hover:bg-white/10 lg:hidden" onClick={() => setOpen(true)} aria-label={label}>
        <Menu size={22} />
      </button>
      {/* portal: a gaveta fica direto no <body>, fora do cabeçalho, para cobrir a tela inteira */}
      {open && createPortal(
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="brand-gradient absolute inset-y-0 left-0 flex w-64 flex-col overflow-y-auto p-3 shadow-xl">
            <button className="mb-2 self-end rounded-md p-1.5 text-white hover:bg-white/10" onClick={() => setOpen(false)} aria-label={label}>
              <X size={20} />
            </button>
            {children}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
