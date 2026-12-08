// Lista + envio de documentos, reutilizado no cliente, na oportunidade e no chamado
import { Upload, Download, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { bytes, date } from "@/lib/format";
import FileInput from "./file-input";
import { uploadDocument, deleteDocument } from "@/actions/documents";
import { Empty, Collapsible, Badge } from "./ui";
import ConfirmButton from "./confirm-button";

const CATS = ["QUOTE", "MINUTES", "TECH_SHEET", "INSPECTION", "COMMUNICATION", "CONTRACT", "OTHER"] as const;

export default async function DocumentsPanel({ accountId, opportunityId, ticketId }: { accountId?: string; opportunityId?: string; ticketId?: string }) {
  const s = await requireSession();
  const { t } = await getDict();
  const where = accountId ? { accountId } : opportunityId ? { opportunityId } : { ticketId };
  const docs = await db.document.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, size: true, category: true, createdAt: true, uploadedBy: { select: { name: true } }, opportunity: { select: { title: true } } },
  });
  const can = canWrite(s.role, "documents");

  return (
    <div className="space-y-4">
      {can && (
        <Collapsible label={<><Upload size={14} /> {t.document.upload}</>}>
          <form action={uploadDocument} className="flex flex-wrap items-start gap-3">
            {accountId && <input type="hidden" name="accountId" value={accountId} />}
            {opportunityId && <input type="hidden" name="opportunityId" value={opportunityId} />}
            {ticketId && <input type="hidden" name="ticketId" value={ticketId} />}
            <div className="min-w-60 flex-1">
              <label className="label">{t.document.name} ({t.document.maxSize})</label>
              <FileInput name="file" maxBytes={5 * 1024 * 1024} tooLargeMessage={t.document.tooLarge} />
            </div>
            <div>
              <label className="label">{t.document.category}</label>
              <select name="category" className="input">
                {CATS.map((c) => <option key={c} value={c}>{t.docCategory[c]}</option>)}
              </select>
            </div>
            {/* rótulo vazio para o botão ficar na linha dos campos, mesmo com a mensagem de erro abaixo do arquivo */}
            <div><span className="label invisible">.</span><button className="btn-primary">{t.app.save}</button></div>
          </form>
        </Collapsible>
      )}
      {docs.length === 0 ? <Empty>{t.app.noData}</Empty> : (
        <table className="table">
          <thead><tr><th>{t.document.name}</th><th>{t.document.category}</th><th>{t.document.size}</th><th>{t.document.uploadedBy}</th><th>{t.document.date}</th><th /></tr></thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id}>
                <td>
                  <a href={`/api/documents/${d.id}`} target="_blank" className="link">{d.name}</a>
                  {accountId && d.opportunity && <div className="text-xs text-slate-400">{d.opportunity.title}</div>}
                </td>
                <td><Badge>{t.docCategory[d.category]}</Badge></td>
                <td>{bytes(d.size)}</td>
                <td>{d.uploadedBy?.name ?? "—"}</td>
                <td>{date(d.createdAt)}</td>
                <td className="text-right">
                  <div className="flex justify-end gap-1">
                    <a href={`/api/documents/${d.id}`} download className="btn-ghost" title={t.document.download}><Download size={14} /></a>
                    {can && (
                      <form action={deleteDocument.bind(null, d.id)}>
                        <ConfirmButton message={t.app.confirmDelete} className="btn-ghost text-red-600"><Trash2 size={14} /></ConfirmButton>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
