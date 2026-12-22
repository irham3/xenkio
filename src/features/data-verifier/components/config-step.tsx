import { Checkbox } from '@/components/ui/checkbox';
import type { Project } from '../types';
import { toMatchType } from '../lib/results';
import type { DataVerifier } from '../hooks/use-data-verifier';
import { columnOptions, FieldSelect } from './field-select';

const MATCH_TYPES = [
    { value: 'exact', label: 'Exact match' },
    { value: 'contains', label: 'Contains (partial)' },
    { value: 'fuzzy', label: 'Fuzzy (typo detection)' },
];

export function ConfigStep({ verifier, project }: { verifier: DataVerifier; project: Project }) {
    const { setSaved, setProject, updateSource, updateMapping, addMapping, removeMapping, runCompare } = verifier;
    const flags = [
        { key: 'checkDuplicates', id: 'dupe-check', label: 'Check duplicate rows in target' },
        { key: 'caseSensitive', id: 'case-check', label: 'Match upper and lower case exactly' },
        { key: 'ignoreWhitespace', id: 'space-check', label: 'Ignore extra spaces in keys and values' },
    ] as const;

    return (
        <div className="space-y-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-semibold text-ink">Match the columns</h2>
                <button
                    type="button"
                    onClick={() => setSaved((prev) => ({ ...prev, project: null }))}
                    className="link-action"
                >
                    Back to the data
                </button>
            </div>

            <div className="grid gap-9 md:grid-cols-2">
                <section className="space-y-2">
                    <h3 className="text-xl font-semibold text-ink">How rows are read</h3>
                    {flags.map((flag) => (
                        <label
                            key={flag.id}
                            htmlFor={flag.id}
                            className="flex min-h-11 cursor-pointer items-center gap-3"
                        >
                            <Checkbox
                                id={flag.id}
                                checked={project[flag.key]}
                                onCheckedChange={(value) => setProject((p) => ({ ...p, [flag.key]: value === true }))}
                            />
                            <span className="text-ink">{flag.label}</span>
                        </label>
                    ))}
                    {project.checkDuplicates && (
                        <FieldSelect
                            label="Unique identifier in target"
                            value={project.duplicateKey}
                            options={columnOptions(project.targetHeaders)}
                            onChange={(duplicateKey) => setProject((p) => ({ ...p, duplicateKey }))}
                        />
                    )}
                </section>

                <section className="space-y-4">
                    <h3 className="text-xl font-semibold text-ink">Which column finds the record</h3>
                    {project.sources.map((src) => (
                        <fieldset key={src.id}>
                            <legend className="font-semibold text-ink">{src.name}</legend>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <FieldSelect
                                    label="Source key"
                                    value={src.sourceKey}
                                    options={columnOptions(src.headers)}
                                    onChange={(sourceKey) => updateSource(src.id, { sourceKey })}
                                />
                                <FieldSelect
                                    label="Target key"
                                    value={src.targetKey}
                                    options={columnOptions(project.targetHeaders)}
                                    onChange={(targetKey) => updateSource(src.id, { targetKey })}
                                />
                            </div>
                        </fieldset>
                    ))}
                </section>
            </div>

            <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold text-ink">Columns to compare</h3>
                    <button type="button" onClick={addMapping} className="btn-secondary">
                        Add column pair
                    </button>
                </div>
                <ul className="divide-y divide-dashed divide-gray-300 border-y border-dashed border-gray-300">
                    {project.columnMappings.map((m, i) => (
                        <li
                            key={i}
                            className="grid items-end gap-3 py-4 sm:grid-cols-2 min-[54rem]:grid-cols-[1fr_1fr_1fr_1fr_auto]"
                        >
                            <FieldSelect
                                label="Compare target column"
                                value={m.targetColumn}
                                options={columnOptions(project.targetHeaders)}
                                onChange={(targetColumn) => updateMapping(i, { targetColumn })}
                            />
                            <FieldSelect
                                label="With source"
                                value={m.sourceId}
                                options={project.sources.map((s) => ({ value: s.id, label: s.name }))}
                                onChange={(sourceId) => {
                                    const source = project.sources.find((s) => s.id === sourceId);
                                    updateMapping(i, { sourceId, sourceColumn: source?.headers[0] || '' });
                                }}
                            />
                            <FieldSelect
                                label="Source column"
                                value={m.sourceColumn}
                                options={columnOptions(project.sources.find((s) => s.id === m.sourceId)?.headers ?? [])}
                                onChange={(sourceColumn) => updateMapping(i, { sourceColumn })}
                            />
                            <FieldSelect
                                label="Match methodology"
                                value={m.matchType}
                                options={MATCH_TYPES}
                                onChange={(value) => updateMapping(i, { matchType: toMatchType(value) })}
                            />
                            <button
                                type="button"
                                aria-label="Remove column pair"
                                onClick={() => removeMapping(i)}
                                className="link-action justify-self-start"
                            >
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>
                <button type="button" onClick={runCompare} className="btn-primary">
                    Initialize verifier
                </button>
            </section>
        </div>
    );
}
