'use client';

import { QRConfig } from '../types';

interface QrGeneratorFormProps {
    config: QRConfig;
    onChange: (updates: Partial<QRConfig>) => void;
}

export function QrGeneratorForm({ config, onChange }: QrGeneratorFormProps) {
    return (
        <label className="block space-y-1">
            <span className="text-lg font-semibold text-ink">Content</span>
            <input
                id="qr-content"
                value={config.value}
                onChange={(e) => onChange({ value: e.target.value })}
                placeholder="Enter text or URL"
                className="field"
            />
        </label>
    );
}
