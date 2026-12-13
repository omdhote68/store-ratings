interface Props {
  fields: { key: string; label: string; options?: Record<string, string> }[];
  value: (key: string) => string;
  onChange: (changes: Record<string, string>) => void;
}

export function Filters({ fields, value, onChange }: Props) {
  return (
    <div className="filters">
      {fields.map((f) => (
        <label key={f.key}>
          {f.label}
          {f.options ? (
            <select value={value(f.key)} onChange={(e) => onChange({ [f.key]: e.target.value })}>
              <option value="">All</option>
              {Object.entries(f.options).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          ) : (
            <input type="search" value={value(f.key)} onChange={(e) => onChange({ [f.key]: e.target.value })} />
          )}
        </label>
      ))}
    </div>
  );
}
