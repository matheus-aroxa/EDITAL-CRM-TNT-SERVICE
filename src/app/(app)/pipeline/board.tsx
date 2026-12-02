"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { moveStage } from "@/actions/opportunities";

type Card = { id: string; code: number; title: string; account: string; value: number; priority: string; owner: string | null; days: number; stage: string };
type Props = { cards: Card[]; stages: string[]; stageLabels: Record<string, string>; priorityLabels: Record<string, string>; lostPrompt: string; canEdit: boolean; locale: string };

const prioColor: Record<string, string> = { LOW: "bg-slate-300", MEDIUM: "bg-sky-400", HIGH: "bg-amber-400", URGENT: "bg-red-500" };

// Quadro kanban: arrastar um cartão muda a fase (com atualização otimista, a tela não espera o servidor)
export default function Board({ cards, stages, stageLabels, priorityLabels, lostPrompt, canEdit, locale }: Props) {
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(cards, (state, m: { id: string; stage: string }) => state.map((c) => (c.id === m.id ? { ...c, stage: m.stage, days: 0 } : c)));
  const fmt = new Intl.NumberFormat(locale === "pt" ? "pt-BR" : "it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

  function drop(e: React.DragEvent, stage: string) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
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
            className={clsx("flex w-64 shrink-0 flex-col rounded-lg border", stage === "WON" ? "border-emerald-200 bg-emerald-50/50" : stage === "LOST" ? "border-red-200 bg-red-50/40" : "border-slate-200 bg-slate-100/60")}
          >
            <div className="border-b border-slate-200 px-3 py-2">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-700"><span>{stageLabels[stage]}</span><span className="rounded-full bg-white px-2 text-xs text-slate-500">{col.length}</span></div>
              <div className="text-xs text-slate-500">{fmt.format(total)}</div>
            </div>
            <div className="flex min-h-40 flex-1 flex-col gap-2 p-2">
              {col.map((c) => (
                <div
                  key={c.id}
                  draggable={canEdit}
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                  className={clsx("rounded-md border border-slate-200 bg-white p-2.5 shadow-sm", canEdit && "cursor-grab active:cursor-grabbing")}
                >
                  <div className="flex items-start gap-2">
                    <span className={clsx("mt-1.5 h-2 w-2 shrink-0 rounded-full", prioColor[c.priority])} title={priorityLabels[c.priority]} />
                    <Link href={`/opportunities/${c.id}`} className="text-sm font-medium leading-snug text-slate-800 hover:text-brand-700">{c.title}</Link>
                  </div>
                  <div className="mt-1 truncate pl-4 text-xs text-slate-500">#{c.code} · {c.account}</div>
                  <div className="mt-2 flex items-center justify-between pl-4 text-xs">
                    <span className="font-semibold text-slate-700">{fmt.format(c.value)}</span>
                    <span className={clsx("text-slate-400", c.days > 14 && !["WON", "LOST"].includes(c.stage) && "font-medium text-amber-600")}>{c.days} d{c.owner ? ` · ${c.owner.split(" ")[0]}` : ""}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
