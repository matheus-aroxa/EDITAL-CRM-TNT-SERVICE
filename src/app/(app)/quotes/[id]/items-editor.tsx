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

  return (
    <div>
      <div className="overflow-x-auto">
      <table className="table min-w-[560px]">
        <thead>
          <tr><th>{labels.description}</th><th className="w-24 text-right">{labels.quantity}</th><th className="w-36 text-right">{labels.unitPrice}</th><th className="w-36 text-right">{labels.total}</th>{!readOnly && <th className="w-10" />}</tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={i}>
              <td><input name="item_description" value={it.description} onChange={(e) => set(i, "description", e.target.value)} readOnly={readOnly} className="input" /></td>
              <td><input name="item_quantity" type="number" step="0.01" value={it.quantity} onChange={(e) => set(i, "quantity", e.target.value)} readOnly={readOnly} className="input text-right" /></td>
              <td><input name="item_unitPrice" type="number" step="0.01" value={it.unitPrice} onChange={(e) => set(i, "unitPrice", e.target.value)} readOnly={readOnly} className="input text-right" /></td>
              <td className="pt-3.5 text-right">{fmt.format((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0))}</td>
              {!readOnly && <td><button type="button" className="btn-ghost text-red-600" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}><Trash2 size={14} /></button></td>}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} className="px-3 py-2 text-right font-semibold">{labels.total}</td>
            <td className="px-3 py-2 text-right text-base font-semibold">{fmt.format(total)}</td>
            {!readOnly && <td />}
          </tr>
        </tfoot>
      </table>
      </div>
      {!readOnly && (
        <button type="button" className="btn-secondary mt-2" onClick={() => setItems((xs) => [...xs, { description: "", quantity: 1, unitPrice: 0 }])}>
          <Plus size={14} /> {labels.addItem}
        </button>
      )}
    </div>
  );
}
