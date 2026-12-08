"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { moveStage } from "@/actions/opportunities";

type Card = { id: string; code: number; title: string; account: string; value: number; priority: string; owner: string | null; days: number; stage: string };
type Props = { cards: Card[]; stages: string[]; stageLabels: Record<string, string>; priorityLabels: Record<string, string>; lostPrompt: string; moveLabel: string; canEdit: boolean; locale: string };

const prioColor: Record<string, string> = { LOW: "border-l-slate-300", MEDIUM: "border-l-sky-400", HIGH: "border-l-amber-400", URGENT: "border-l-red-500" };

// Quadro kanban: arrastar um cartão muda a fase (com atualização otimista, a tela não espera o servidor)
export default function Board({ cards, stages, stageLabels, priorityLabels, lostPrompt, moveLabel, canEdit, locale }: Props) {
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(cards, (state, m: { id: string; stage: string }) => state.map((c) => (c.id === m.id ? { ...c, stage: m.stage, days: 0 } : c)));
  const fmt = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

  function drop(e: React.DragEvent, stage: string) {
    e.preventDefault();
    move(e.dataTransfer.getData("text/plain"), stage);
  }

  // usado pelo arrasto (computador) e pelo seletor de fase do cartão (celular, onde o arrasto não funciona: DEF-06)
  function move(id: string, stage: string) {
    const card = optimistic.find((c) => c.id === id);
    if (!card || card.stage === stage) return;
    let reason: string | null = null;
    if (stage === "LOST") {
      reason = window.prompt(lostPrompt);
      if (!reason) return;
    }
    start(async () => {
      setOptimistic({ id, stage });
      await moveStage(id, stage as Parameters<typeof moveStage>[1], reason);
    });
  }

  return (
    <div className={clsx("flex gap-3 overflow-x-auto pb-4", pending && "cursor-wait")}>
      {stages.map((stage) => {
        const col = optimistic.filter((c) => c.stage === stage);
        const total = col.reduce((s, c) => s + c.value, 0);
        return (
          <div
            key={stage}
            onDragOver={(e) => canEdit && e.preventDefault()}
            onDrop={(e) => drop(e, stage)}
            className={clsx("flex w-72 shrink-0 flex-col rounded-xl", stage === "WON" ? "bg-emerald-50/70" : stage === "LOST" ? "bg-red-50/60" : "bg-slate-200/40")}
          >
            <div className="px-3 pb-1 pt-3">
              <div className="flex items-center justify-between text-sm font-bold text-ink"><span>{stageLabels[stage]}</span><span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-500">{col.length}</span></div>
              <div className="text-xs text-slate-500">{fmt.format(total)}</div>
            </div>
            <div className="flex min-h-40 flex-1 flex-col gap-2 p-2">
              {col.map((c) => (
                <div
                  key={c.id}
                  draggable={canEdit}
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                  className={clsx("rounded-lg border border-l-[3px] border-line bg-white p-3 shadow-[0_1px_2px_rgba(20,22,43,0.06)]", prioColor[c.priority], canEdit && "cursor-grab active:cursor-grabbing")}
                >
                  <Link href={`/opportunities/${c.id}`} className="text-sm font-semibold leading-snug text-ink hover:text-brand-700" title={priorityLabels[c.priority]}>{c.title}</Link>
                  <div className="mt-1 truncate text-xs text-slate-500">#{c.code} · {c.account}</div>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-ink">{fmt.format(c.value)}</span>
                    <span className={clsx("text-slate-400", c.days > 14 && !["WON", "LOST"].includes(c.stage) && "font-medium text-amber-600")}>{c.days} d{c.owner ? ` · ${c.owner.split(" ")[0]}` : ""}</span>
                  </div>
                  {canEdit && (
                    <select
                      aria-label={moveLabel}
                      value={c.stage}
                      onChange={(e) => move(c.id, e.target.value)}
                      className="input mt-2 py-1 text-xs lg:hidden"
                    >
                      {stages.map((st) => <option key={st} value={st}>{stageLabels[st]}</option>)}
                    </select>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
