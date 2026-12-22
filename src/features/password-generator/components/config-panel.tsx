'use client';

import { Choices } from '@/components/tools/spread';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import type { PasswordConfig } from '../types';

interface ConfigPanelProps {
    config: PasswordConfig;
    updateConfig: (updates: Partial<PasswordConfig>) => void;
}

const CHARACTER_SETS = [
    { id: 'includeUppercase', label: 'Uppercase (ABC)' },
    { id: 'includeLowercase', label: 'Lowercase (abc)' },
    { id: 'includeNumbers', label: 'Numbers (123)' },
    { id: 'includeSymbols', label: 'Symbols (#$&)' },
] as const;

const SEPARATORS = [
    { value: '-', label: '-' },
    { value: '_', label: '_' },
    { value: '.', label: '.' },
    { value: ' ', label: 'Space' },
];

const check = 'size-[1.125rem] accent-primary';

export function ConfigPanel({ config, updateConfig }: ConfigPanelProps) {
    const chosenSets = CHARACTER_SETS.filter((set) => config[set.id]).length;

    return (
        <div className="space-y-3">
            <Choices
                legend="Password type"
                name="password-type"
                value={config.type}
                options={[
                    { value: 'random', label: 'Random' },
                    { value: 'memorable', label: 'Memorable' },
                ]}
                onChange={(type) => updateConfig({ type })}
            />

            {config.type === 'random' ? (
                <>
                    <p className="font-medium text-ink">Length: {config.length} characters</p>
                    <Slider
                        aria-label="Password length"
                        min={6}
                        max={128}
                        value={[config.length]}
                        onValueChange={([v]) => updateConfig({ length: v })}
                    />
                    <div className="grid gap-x-6 sm:grid-cols-2">
                        {CHARACTER_SETS.map((set) => (
                            <label key={set.id} className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                                <input
                                    type="checkbox"
                                    checked={config[set.id]}
                                    // The last selected character set cannot be turned off.
                                    disabled={config[set.id] && chosenSets === 1}
                                    onChange={(e) => updateConfig({ [set.id]: e.target.checked })}
                                    className={check}
                                />
                                {set.label}
                            </label>
                        ))}
                    </div>
                    <div className="flex min-h-11 items-center justify-between gap-4">
                        <label htmlFor="exclude-ambiguous" className="text-ink">
                            Exclude ambiguous characters
                            <span className="block text-gray-600">No I, l, 1, O, o, 0, |</span>
                        </label>
                        <Switch
                            id="exclude-ambiguous"
                            checked={config.excludeAmbiguous}
                            onCheckedChange={(checked) => updateConfig({ excludeAmbiguous: checked })}
                        />
                    </div>
                </>
            ) : (
                <>
                    <p className="font-medium text-ink">Word count: {config.wordCount} words</p>
                    <Slider
                        aria-label="Word count"
                        min={3}
                        max={10}
                        value={[config.wordCount]}
                        onValueChange={([v]) => updateConfig({ wordCount: v })}
                    />
                    <Choices
                        legend="Separator"
                        showLegend
                        name="password-separator"
                        value={config.separator}
                        options={SEPARATORS}
                        onChange={(separator) => updateConfig({ separator })}
                    />
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <input
                            type="checkbox"
                            checked={config.capitalize}
                            onChange={(e) => updateConfig({ capitalize: e.target.checked })}
                            className={check}
                        />
                        Capitalize words
                    </label>
                </>
            )}
        </div>
    );
}
