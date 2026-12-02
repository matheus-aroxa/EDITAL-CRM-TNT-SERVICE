import { CheckSquare, Square, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { applyChecklist, toggleChecklistItem, deleteChecklist } from "@/actions/checklists";
import { Empty } from "./ui";
import ConfirmButton from "./confirm-button";

export default async function ChecklistsPanel({ activityId, opportunityId, path }: { activityId?: string; opportunityId?: string; path: string }) {
  const s = await requireSession();
  const { t } = await getDict();
  const [lists, templates] = await Promise.all([
    db.checklist.findMany({ where: activityId ? { activityId } : { opportunityId }, include: { items: { orderBy: { order: "asc" } } }, orderBy: { createdAt: "asc" } }),
    db.checklistTemplate.findMany({ orderBy: { name: "asc" } }),
  ]);
  const can = canWrite(s.role, "activities");

  return (
    <div className="space-y-4">
      {lists.length === 0 && <Empty>{t.app.noData}</Empty>}
      {lists.map((c) => {
        const done = c.items.filter((i) => i.done).length;
        return (
          <div key={c.id}>
            <div className="mb-1 flex items-center justify-between">
              <div className="text-sm font-medium">{c.title} <span className="text-xs text-slate-400">({done}/{c.items.length})</span></div>
              {can && <form action={deleteChecklist.bind(null, c.id, path)}><ConfirmButton message={t.app.confirmDelete} className="btn-ghost text-red-600"><Trash2 size={13} /></ConfirmButton></form>}
            </div>
            <div className="mb-2 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${c.items.length ? (done / c.items.length) * 100 : 0}%` }} /></div>
            <ul className="space-y-0.5">
              {c.items.map((i) => (
                <li key={i.id}>
                  <form action={toggleChecklistItem.bind(null, i.id, path)}>
                    <button disabled={!can} className={`flex w-full items-center gap-2 rounded px-1 py-0.5 text-left text-sm hover:bg-slate-50 ${i.done ? "text-slate-400 line-through" : ""}`}>
                      {i.done ? <CheckSquare size={15} className="text-emerald-600" /> : <Square size={15} className="text-slate-400" />} {i.label}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {can && templates.length > 0 && (
        <form action={applyChecklist} className="flex gap-2 border-t border-slate-100 pt-3">
          {activityId && <input type="hidden" name="activityId" value={activityId} />}
          {opportunityId && <input type="hidden" name="opportunityId" value={opportunityId} />}
          <input type="hidden" name="path" value={path} />
          <select name="templateId" className="input">{templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <button className="btn-secondary">{t.checklist.apply}</button>
        </form>
      )}
    </div>
  );
}
