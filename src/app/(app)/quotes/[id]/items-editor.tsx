"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

type Item = { description: string; quantity: number; unitPrice: number };

// Editor de itens do orçamento com total calculado na hora
export default function ItemsEditor({ initial, labels, locale, readOnly }: { initial: Item[]; labels: { description: string; quantity: string; unitPrice: string; total: string; addItem: string }; locale: string; readOnly?: boolean }) {
  const [items, setItems] = useState<Item[]>(initial.length ? initial : [{ description: "", quantity: 1, unitPrice: 0 }]);
  const fmt = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
  const total = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const set = (i: number, k: keyof Item, v: string) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, [k]: k === "description" ? v : Number(v) } : x)));

  // Celular: cada item é um bloco (descrição em largura total, quantidade e preço lado a lado, subtotal visível).
  // Computador: mesma grade em formato de tabela (DEF-08).
  const row = "grid grid-cols-2 gap-2 md:grid-cols-[1fr_6rem_9rem_9rem_2.5rem] md:items-center";
  return (
    <div>
      <div className={`${row} hidden border-b border-line pb-2 text-xs font-semibold text-slate-500 md:grid`}>
        <div>{labels.description}</div><div className="text-right">{labels.quantity}</div><div className="text-right">{labels.unitPrice}</div><div className="text-right">{labels.total}</div><div />
      </div>
      <div className="divide-y divide-line">
        {items.map((it, i) => (
          <div key={i} className={`${row} py-3 md:py-2`}>
            <label className="col-span-2 md:col-span-1">
              <span className="label md:hidden">{labels.description}</span>
              <input name="item_description" value={it.description} onChange={(e) => set(i, "description", e.target.value)} readOnly={readOnly} className="input" />
            </label>
            <label>
              <span className="label md:hidden">{labels.quantity}</span>
              <input name="item_quantity" type="number" step="0.01" inputMode="decimal" value={it.quantity} onChange={(e) => set(i, "quantity", e.target.value)} readOnly={readOnly} className="input text-right" />
            </label>
            <label>
              <span className="label md:hidden">{labels.unitPrice}</span>
              <input name="item_unitPrice" type="number" step="0.01" inputMode="decimal" value={it.unitPrice} onChange={(e) => set(i, "unitPrice", e.target.value)} readOnly={readOnly} className="input text-right" />
            </label>
            <div className="flex items-center justify-between text-sm md:block md:text-right">
              <span className="text-slate-500 md:hidden">{labels.total}</span>
              <span className="font-medium">{fmt.format((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0))}</span>
            </div>
            <div className="flex justify-end">
              {!readOnly && <button type="button" className="btn-ghost text-red-600" aria-label="Elimina" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}><Trash2 size={14} /></button>}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-line pt-3 md:justify-end md:gap-6">
        <span className="font-semibold">{labels.total}</span>
        <span className="text-base font-semibold">{fmt.format(total)}</span>
      </div>
      {!readOnly && (
        <button type="button" className="btn-secondary mt-2" onClick={() => setItems((xs) => [...xs, { description: "", quantity: 1, unitPrice: 0 }])}>
          <Plus size={14} /> {labels.addItem}
        </button>
      )}
    </div>
  );
}
