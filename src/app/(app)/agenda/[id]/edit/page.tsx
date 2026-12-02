import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireWrite } from "@/lib/auth";
import { toDateTimeInput } from "@/lib/format";
import { saveActivity } from "@/actions/activities";
import { PageHeader } from "@/components/ui";
import ActivityForm from "../../activity-form";
import { activityFormProps } from "../../form-data";

export default async function EditActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireWrite("activities");
  const { t } = await getDict();
  const a = await db.activity.findUnique({ where: { id } });
  if (!a) notFound();
  const props = await activityFormProps();
  return (
    <>
      <PageHeader title={`${t.app.edit}: ${a.title}`} />
      <ActivityForm
        {...props}
        action={saveActivity.bind(null, id)}
        cancelHref={`/agenda/${id}`}
        initial={{ ...a, startAt: toDateTimeInput(a.startAt), endAt: toDateTimeInput(a.endAt), data: (a.data as Record<string, unknown>) ?? null }}
      />
    </>
  );
}
