import type { Option } from "@/lib/lookups";

export default function Select({ name, options, defaultValue, empty = true, required, className, emptyLabel = "—" }: { name: string; options: Option[]; defaultValue?: string | null; empty?: boolean; required?: boolean; className?: string; emptyLabel?: string }) {
  return (
    <select name={name} defaultValue={defaultValue ?? ""} required={required} className={className ?? "input"}>
      {empty && <option value="">{emptyLabel}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
