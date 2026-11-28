'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const ALL = '__all__';

interface IdSelectProps {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (value: string) => void;
  /** Adds an "All …" option where "" means no filter. */
  allowAll?: boolean;
  className?: string;
}

/** Dropdown over records with ids (projects, employees). */
export function IdSelect({ label, value, options, onChange, allowAll = true, className }: IdSelectProps) {
  return (
    <Select value={value || (allowAll ? ALL : undefined)} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
      <SelectTrigger className={className} aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value={ALL}>All {label.toLowerCase()}</SelectItem>}
        {options.map((o) => (
          <SelectItem key={o.id} value={o.id}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
