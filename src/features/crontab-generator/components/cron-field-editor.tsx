'use client';

import { cn } from '@/lib/utils';
import { Choices } from '@/components/tools/spread';
import { CronField, CronFieldType } from '../types';
import { CRON_FIELD_META } from '../lib/cron-utils';

interface CronFieldEditorProps {
    fieldType: CronFieldType;
    field: CronField;
    onChange: (fieldType: CronFieldType, field: CronField) => void;
}

export function CronFieldEditor({ fieldType, field, onChange }: CronFieldEditorProps) {
    const meta = CRON_FIELD_META[fieldType];
    const types: CronField['type'][] = ['every', 'specific', 'step', 'range'];
    const typeLabels: Record<CronField['type'], string> = {
        every: 'Every',
        specific: 'Specific',
        step: 'Interval',
        range: 'Range',
    };

    const handleTypeChange = (type: CronField['type']) => {
        const newField: CronField = { type, values: [] };
        if (type === 'step') newField.stepValue = fieldType === 'minute' ? 5 : 1;
        if (type === 'range') {
            newField.rangeStart = meta.min;
            newField.rangeEnd = meta.max;
        }
        onChange(fieldType, newField);
    };

    const handleToggleValue = (val: number) => {
        const newValues = field.values.includes(val) ? field.values.filter((v) => v !== val) : [...field.values, val];
        onChange(fieldType, { ...field, values: newValues });
    };

    const allValues: number[] = [];
    for (let i = meta.min; i <= meta.max; i++) allValues.push(i);

    const number = (label: string, value: number, min: number, commit: (next: number) => void) => (
        <input
            type="number"
            min={min}
            max={meta.max}
            aria-label={`${meta.label} ${label}`}
            value={value}
            onChange={(e) => {
                const next = parseInt(e.target.value, 10);
                if (!isNaN(next) && next >= min && next <= meta.max) commit(next);
            }}
            className="field w-24 font-mono"
        />
    );

    return (
        <div className="border-b border-gray-300 pb-3">
            <Choices
                legend={meta.label}
                showLegend
                name={`cron-${fieldType}`}
                value={field.type}
                options={types.map((t) => ({ value: t, label: typeLabels[t] }))}
                onChange={handleTypeChange}
            />

            {field.type === 'specific' && (
                <div className="flex max-h-48 flex-wrap gap-1 overflow-y-auto">
                    {allValues.map((val) => {
                        const label = meta.displayLabels ? meta.displayLabels[val - meta.min] : val.toString();
                        const on = field.values.includes(val);
                        return (
                            <button
                                key={val}
                                type="button"
                                aria-pressed={on}
                                onClick={() => handleToggleValue(val)}
                                className={cn(
                                    'h-11 min-w-11 cursor-pointer border-b-2 px-1 font-mono',
                                    on
                                        ? 'theme-fixed border-[#0a1a2a] bg-[#ffe08a] font-semibold text-[#0a1a2a]'
                                        : 'border-gray-300 text-ink',
                                )}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>
            )}

            {field.type === 'step' && (
                <div className="flex flex-wrap items-center gap-3 text-ink">
                    Every
                    {number('interval', field.stepValue ?? 1, 1, (stepValue) =>
                        onChange(fieldType, { ...field, stepValue }),
                    )}
                    {meta.label.toLowerCase()}(s)
                </div>
            )}

            {field.type === 'range' && (
                <div className="flex flex-wrap items-center gap-3 text-ink">
                    From
                    {number('from', field.rangeStart ?? meta.min, meta.min, (rangeStart) =>
                        onChange(fieldType, { ...field, rangeStart }),
                    )}
                    to
                    {number('to', field.rangeEnd ?? meta.max, meta.min, (rangeEnd) =>
                        onChange(fieldType, { ...field, rangeEnd }),
                    )}
                </div>
            )}
        </div>
    );
}
