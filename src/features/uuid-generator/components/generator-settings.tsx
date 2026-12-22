'use client';

import { Choices } from '@/components/tools/spread';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { isNameBased, NAMESPACES } from '../lib/uuid-utils';
import { type UUIDConfig } from '../types';

interface GeneratorSettingsProps {
    config: UUIDConfig;
    updateConfig: (updates: Partial<UUIDConfig>) => void;
    onGenerate: () => void;
}

const VERSIONS = (['v1', 'v3', 'v4', 'v5', 'v6', 'v7'] as const).map((value) => ({
    value,
    label: value.toUpperCase(),
}));

export function GeneratorSettings({ config, updateConfig, onGenerate }: GeneratorSettingsProps) {
    const nameBased = isNameBased(config.version);

    return (
        <div className="space-y-4">
            <Choices
                legend="UUID version"
                showLegend
                name="uuid-version"
                value={config.version}
                options={VERSIONS}
                onChange={(version) => updateConfig({ version })}
            />

            <div>
                <p className="mb-3 font-medium text-ink">Quantity: {nameBased ? 1 : config.count}</p>
                <Slider
                    min={1}
                    max={50}
                    step={1}
                    aria-label="Quantity"
                    disabled={nameBased}
                    value={[config.count]}
                    onValueChange={([v]) => updateConfig({ count: v })}
                />
                {nameBased && <p className="text-gray-600">The same name and namespace always give the same UUID</p>}
            </div>

            <div>
                {(
                    [
                        ['uuid-uppercase', 'Uppercase', 'uppercase'],
                        ['uuid-hyphens', 'Hyphens', 'hyphens'],
                    ] as const
                ).map(([id, label, key]) => (
                    <div key={id} className="flex min-h-11 items-center justify-between gap-4">
                        <label htmlFor={id} className="text-ink">
                            {label}
                        </label>
                        <Switch
                            id={id}
                            checked={config[key]}
                            onCheckedChange={(checked) => updateConfig({ [key]: checked })}
                        />
                    </div>
                ))}
            </div>

            {nameBased && (
                <div className="space-y-3">
                    <p className="font-semibold text-ink">Namespace source for {config.version.toUpperCase()}</p>
                    <label className="block">
                        <span className="block font-medium text-ink">Namespace</span>
                        <select
                            value={config.namespace}
                            onChange={(e) => updateConfig({ namespace: e.target.value })}
                            className="field mt-1"
                        >
                            <option value={NAMESPACES.DNS}>DNS (default)</option>
                            <option value={NAMESPACES.URL}>URL</option>
                            <option value={NAMESPACES.OID}>OID</option>
                            <option value={NAMESPACES.X500}>X.500</option>
                        </select>
                    </label>
                    <label className="block">
                        <span className="block font-medium text-ink">Source name</span>
                        <input
                            type="text"
                            value={config.name}
                            onChange={(e) => updateConfig({ name: e.target.value })}
                            placeholder="for example xenkio.com"
                            className="field mt-1 font-mono placeholder:text-gray-600"
                        />
                    </label>
                </div>
            )}

            <button type="button" onClick={onGenerate} className="btn-primary">
                Generate
            </button>
        </div>
    );
}
