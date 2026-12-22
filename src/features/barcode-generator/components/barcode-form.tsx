'use client';

import { BarcodeConfig, BarcodeFormat } from '../types';
import { CheckRow } from '@/features/box-shadow/components/css-sheet';

interface BarcodeFormProps {
    config: BarcodeConfig;
    onChange: (updates: Partial<BarcodeConfig>) => void;
}

export function BarcodeForm({ config, onChange }: BarcodeFormProps) {
    const formats: { value: BarcodeFormat; label: string }[] = [
        { value: 'CODE128', label: 'CODE128' },
        { value: 'CODE128A', label: 'CODE128A' },
        { value: 'CODE128B', label: 'CODE128B' },
        { value: 'CODE128C', label: 'CODE128C' },
        { value: 'EAN13', label: 'EAN13' },
        { value: 'EAN8', label: 'EAN8' },
        { value: 'UPC', label: 'UPC' },
        { value: 'CODE39', label: 'CODE39' },
        { value: 'CODE93', label: 'CODE93' },
        { value: 'codabar', label: 'Codabar' },
        { value: 'ITF14', label: 'ITF14' },
        { value: 'ITF', label: 'ITF' },
        { value: 'MSI', label: 'MSI' },
        { value: 'MSI10', label: 'MSI10' },
        { value: 'MSI11', label: 'MSI11' },
        { value: 'MSI1010', label: 'MSI1010' },
        { value: 'MSI1110', label: 'MSI1110' },
        { value: 'pharmacode', label: 'Pharmacode' },
    ];

    return (
        <div className="space-y-4">
            <label className="block space-y-1">
                <span className="text-ink">Value</span>
                <input
                    id="barcode-value"
                    value={config.value}
                    onChange={(e) => onChange({ value: e.target.value })}
                    placeholder="Enter barcode value"
                    className="field font-mono"
                />
            </label>
            <label className="block space-y-1">
                <span className="text-ink">Format</span>
                <select
                    id="barcode-format"
                    value={config.format}
                    onChange={(e) => {
                        const format = formats.find((fmt) => fmt.value === e.target.value)?.value;
                        if (format) onChange({ format });
                    }}
                    className="field"
                >
                    {formats.map((fmt) => (
                        <option key={fmt.value} value={fmt.value}>
                            {fmt.label}
                        </option>
                    ))}
                </select>
            </label>
            <CheckRow
                label="Show text (value)"
                checked={config.displayValue}
                onChange={(displayValue) => onChange({ displayValue })}
            />
        </div>
    );
}
