"use client";
// Formulários que abrem na própria página (DEF-02, DEF-03, DEF-13, DEF-14).
// - inline: o painel abre abaixo do botão, com "Annulla" para fechar.
// - modal: o painel abre como janela sobre a página (edições), em largura total no celular.
// Em ambos: Esc fecha, o botão mostra que está aberto e o painel fecha sozinho depois de salvar.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import clsx from "clsx";

type Props = {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  buttonClass?: string;
  modal?: boolean;
  title?: React.ReactNode;
  cancelLabel?: string;
  defaultOpen?: boolean;
  closeOnSubmit?: boolean;
};

export default function Collapsible({ label, children, className, buttonClass = "btn-secondary", modal, title, cancelLabel = "Annulla", defaultOpen, closeOnSubmit = true }: Props) {
  const [open, setOpen] = useState(!!defaultOpen);
  const [mounted, setMounted] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    panel.current?.querySelector<HTMLElement>("input:not([type=hidden]),select,textarea")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // fecha depois que o formulário é enviado (a validação do navegador já passou)
  const onSubmitCapture = () => closeOnSubmit && setTimeout(() => setOpen(false), 600);

  // "Annulla" sempre no canto superior direito do painel, na mesma posição em todos os formulários
  const close = (
    <button type="button" className="btn-ghost px-2 py-1 text-xs text-slate-500" onClick={() => setOpen(false)}>
      <X size={14} /> {cancelLabel}
    </button>
  );

  const body = modal ? (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 p-3 pt-16 sm:p-6 sm:pt-24" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div ref={panel} role="dialog" aria-modal="true" className="max-h-[80vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-line bg-white p-4 text-left shadow-xl sm:p-5" onSubmitCapture={onSubmitCapture}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="font-semibold text-ink">{title}</div>
          {close}
        </div>
        {children}
      </div>
    </div>
  ) : (
    <div ref={panel} className="mt-3 rounded-xl border border-line bg-canvas p-4 pt-2" onSubmitCapture={onSubmitCapture}>
      <div className="mb-1 flex justify-end">{close}</div>
      {children}
    </div>
  );

  return (
    <div className={clsx(!modal && className, modal && "contents")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={clsx(buttonClass, open && !modal && "ring-2 ring-brand-200 bg-brand-50")}>{label}</button>
      {open && (modal ? mounted && createPortal(body, document.body) : body)}
    </div>
  );
}
