import type { PageInfo } from '@/features/sign-pdf/placement';
import type { FormField, FormValue } from '../lib/forms';

interface FormLayerProps {
    page: PageInfo;
    fields: FormField[];
    values: Record<string, FormValue>;
    onChange: (name: string, value: FormValue) => void;
}

const area = (page: PageInfo, f: FormField) => ({
    left: `${(f.x / page.width) * 100}%`,
    top: `${(f.y / page.height) * 100}%`,
    width: `${(f.width / page.width) * 100}%`,
    height: `${(f.height / page.height) * 100}%`,
});

const control =
    'absolute m-0 box-border border border-primary/40 bg-[#e8f0fe] p-0 text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-70';

/** The form fields of a page as real inputs on top of it. Opaque, so the field drawn in the file does not show through. */
export function FormLayer({ page, fields, values, onChange }: FormLayerProps) {
    return (
        <>
            {fields.map((f) => {
                const value = values[f.name] ?? f.initial;
                const style = { ...area(page, f), fontSize: `${(Math.min(f.height * 0.7, 14) / page.width) * 100}cqw` };
                if (f.kind === 'check') {
                    return (
                        <input
                            key={f.id}
                            type="checkbox"
                            aria-label={f.name}
                            disabled={f.readOnly}
                            checked={Boolean(value)}
                            className={`${control} cursor-pointer accent-primary`}
                            style={style}
                            onChange={(e) => onChange(f.name, e.target.checked)}
                        />
                    );
                }
                if (f.kind === 'radio') {
                    return (
                        <input
                            key={f.id}
                            type="radio"
                            aria-label={`${f.name}: ${f.choice}`}
                            disabled={f.readOnly}
                            checked={value === f.choice}
                            className={`${control} cursor-pointer rounded-full accent-primary`}
                            style={style}
                            onChange={() => onChange(f.name, f.choice ?? '')}
                        />
                    );
                }
                if (f.kind === 'choice') {
                    return (
                        <select
                            key={f.id}
                            aria-label={f.name}
                            disabled={f.readOnly}
                            value={String(value)}
                            className={`${control} px-1`}
                            style={style}
                            onChange={(e) => onChange(f.name, e.target.value)}
                        >
                            <option value="" />
                            {f.options?.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                    );
                }
                const Tag = f.multiline ? 'textarea' : 'input';
                return (
                    <Tag
                        key={f.id}
                        aria-label={f.name}
                        disabled={f.readOnly}
                        maxLength={f.maxLength}
                        value={String(value)}
                        className={`${control} px-1 ${f.multiline ? 'resize-none py-0.5' : ''}`}
                        style={style}
                        onChange={(e) => onChange(f.name, e.target.value)}
                        onPointerDown={(e) => e.stopPropagation()}
                    />
                );
            })}
        </>
    );
}
