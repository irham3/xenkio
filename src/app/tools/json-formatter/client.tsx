'use client';

import { useState } from 'react';
import { Choices, Spread } from '@/components/tools/spread';
import { useHandedText } from '@/components/tools/use-handed-text';
import { JsonInputPanel } from '@/features/json-formatter/components/json-input-panel';
import { JsonOutputPanel } from '@/features/json-formatter/components/json-output-panel';
import { INDENT_SIZES } from '@/features/json-formatter/constants';
import { useJsonFormatter } from '@/features/json-formatter/hooks/use-json-formatter';
import type { JsonView } from '@/features/json-formatter/types';

const VIEWS: readonly { value: JsonView; label: string }[] = [
    { value: 'format', label: 'Readable' },
    { value: 'minify', label: 'One line' },
    { value: 'graph', label: 'Tree' },
    { value: 'typescript', label: 'TypeScript' },
];

export default function JsonFormatterClient() {
    const [view, setView] = useState<JsonView>('format');
    const { options, result, stats, updateOption } = useJsonFormatter(view);
    const setJson = (json: string) => updateOption('json', json);
    useHandedText(setJson);

    const download = () => {
        if (!result?.formatted) return;
        const url = URL.createObjectURL(new Blob([result.formatted], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'formatted.json';
        link.click();
        URL.revokeObjectURL(url);
    };

    const indent = options.indentType === 'TAB' ? 'TAB' : String(options.indentSize);
    const setIndent = (value: string) => {
        const size = INDENT_SIZES.find(({ id }) => String(id) === value);
        updateOption('indentType', size ? 'SPACE' : 'TAB');
        if (size) updateOption('indentSize', size.id);
    };

    return (
        <Spread
            toolbar={
                <>
                    <Choices legend="Output" name="json-view" value={view} options={VIEWS} onChange={setView} />
                    {view === 'format' && (
                        <label className="flex items-center gap-2 text-ink">
                            Indent
                            <select
                                value={indent}
                                onChange={(event) => setIndent(event.target.value)}
                                className="field w-auto"
                            >
                                {INDENT_SIZES.map((size) => (
                                    <option key={size.id} value={size.id}>
                                        {size.label}
                                    </option>
                                ))}
                                <option value="TAB">Tabs</option>
                            </select>
                        </label>
                    )}
                    {(view === 'format' || view === 'minify') && (
                        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={options.sortKeys}
                                onChange={(event) => updateOption('sortKeys', event.target.checked)}
                                className="size-[1.125rem] accent-primary"
                            />
                            Sort keys A to Z
                        </label>
                    )}
                </>
            }
        >
            <JsonInputPanel json={options.json} onChange={setJson} />
            <JsonOutputPanel
                json={options.json}
                view={view}
                result={result}
                stats={stats}
                error={result?.error ?? null}
                onDownload={download}
                onTry={setJson}
            />
        </Spread>
    );
}
