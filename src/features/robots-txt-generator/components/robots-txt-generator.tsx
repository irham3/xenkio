'use client';

import { useId, useState } from 'react';
import { CaretDown, CaretUp } from '@phosphor-icons/react/dist/ssr';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { CopyAction, PresetRow } from '@/features/box-shadow/components/css-sheet';
import { useRobotsTxtGenerator } from '../hooks/use-robots-txt-generator';
import { PRESETS, COMMON_USER_AGENTS, COMMON_PATHS, getWarnings } from '../lib/robots-txt-utils';
import { RobotRule } from '../types';

const PATH_KINDS = [
    { key: 'disallow', label: 'Disallow', empty: 'No disallow paths, so everything is crawlable' },
    { key: 'allow', label: 'Allow', empty: 'No allow paths' },
] as const;

interface PathListProps {
    rule: RobotRule;
    kind: (typeof PATH_KINDS)[number];
    listId: string;
    onAdd: () => void;
    onChange: (index: number, value: string) => void;
    onRemove: (index: number) => void;
}

function PathList({ rule, kind, listId, onAdd, onChange, onRemove }: PathListProps) {
    const paths = rule[kind.key];
    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between gap-3">
                <span className={cn('font-semibold', kind.key === 'allow' ? 'text-success-700' : 'text-error-600')}>
                    {kind.label}
                </span>
                <button type="button" aria-label={`Add ${kind.label} path`} onClick={onAdd} className="link-action">
                    Add path
                </button>
            </div>
            {paths.length === 0 && <p className="text-gray-600">{kind.empty}</p>}
            {paths.map((path, index) => (
                <div key={index} className="flex items-center gap-3">
                    <input
                        type="text"
                        aria-label={`${kind.label} path ${index + 1}`}
                        value={path}
                        onChange={(event) => onChange(index, event.target.value)}
                        className="field min-w-0 flex-1 font-mono"
                        placeholder="/path/"
                        list={listId}
                    />
                    <button
                        type="button"
                        aria-label={`Remove ${kind.label} path ${index + 1}`}
                        onClick={() => onRemove(index)}
                        className="link-action"
                    >
                        Remove
                    </button>
                </div>
            ))}
        </div>
    );
}

export function RobotsTxtGenerator() {
    const {
        config,
        output,
        addRule,
        removeRule,
        updateRule,
        addPathToRule,
        updatePathInRule,
        removePathFromRule,
        addSitemap,
        updateSitemap,
        removeSitemap,
        applyPreset,
        downloadFile,
    } = useRobotsTxtGenerator();

    // Track collapsed rules so new, preset and reset rules start open.
    const [collapsedRules, setCollapsedRules] = useState<Set<string>>(new Set());
    const fieldId = useId();
    const userAgentListId = `${fieldId}-user-agents`;
    const pathListId = `${fieldId}-paths`;
    const warnings = getWarnings(config);

    const toggleRule = (id: string) => {
        setCollapsedRules((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    return (
        <Spread
            toolbar={
                <div className="flex flex-wrap items-center gap-x-5">
                    <span className="text-ink">Quick presets</span>
                    <PresetRow
                        names={PRESETS.map((preset) => preset.label)}
                        onPick={(index) => applyPreset(PRESETS[index].config)}
                    />
                </div>
            }
        >
            <Leaf title="User-agent rules">
                <datalist id={userAgentListId}>
                    {COMMON_USER_AGENTS.map((ua) => (
                        <option key={ua} value={ua} />
                    ))}
                </datalist>
                <datalist id={pathListId}>
                    {COMMON_PATHS.map((p) => (
                        <option key={p} value={p} />
                    ))}
                </datalist>

                <div>
                    <AnimatePresence initial={false}>
                        {config.rules.map((rule) => {
                            const open = !collapsedRules.has(rule.id);
                            const Caret = open ? CaretUp : CaretDown;
                            return (
                                <motion.div
                                    key={rule.id}
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="overflow-hidden border-b border-dashed border-gray-300"
                                >
                                    <div className="flex items-center gap-4">
                                        <button
                                            type="button"
                                            data-idle=""
                                            onClick={() => toggleRule(rule.id)}
                                            aria-expanded={open}
                                            className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 text-left"
                                        >
                                            <span className="truncate font-mono font-semibold text-ink">
                                                {rule.userAgent || '(no user-agent)'}
                                            </span>
                                            <Caret className="size-4 shrink-0 text-gray-600" weight="bold" />
                                        </button>
                                        {config.rules.length > 1 && (
                                            <button
                                                type="button"
                                                aria-label={`Remove rule for ${rule.userAgent || 'empty user-agent'}`}
                                                onClick={() => removeRule(rule.id)}
                                                className="link-action"
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>

                                    {open && (
                                        <div className="space-y-4 pt-1 pb-4">
                                            <label htmlFor={`${rule.id}-ua`} className="block space-y-1">
                                                <span className="text-ink">User-Agent</span>
                                                <input
                                                    id={`${rule.id}-ua`}
                                                    type="text"
                                                    value={rule.userAgent}
                                                    onChange={(e) => updateRule(rule.id, { userAgent: e.target.value })}
                                                    className="field font-mono"
                                                    placeholder="e.g. Googlebot"
                                                    list={userAgentListId}
                                                />
                                            </label>

                                            {PATH_KINDS.map((kind) => (
                                                <PathList
                                                    key={kind.key}
                                                    rule={rule}
                                                    kind={kind}
                                                    listId={pathListId}
                                                    onAdd={() => addPathToRule(rule.id, kind.key)}
                                                    onChange={(index, value) =>
                                                        updatePathInRule(rule.id, kind.key, index, value)
                                                    }
                                                    onRemove={(index) => removePathFromRule(rule.id, kind.key, index)}
                                                />
                                            ))}

                                            <label htmlFor={`${rule.id}-delay`} className="block space-y-1">
                                                <span className="text-ink">Crawl delay (seconds)</span>
                                                <input
                                                    id={`${rule.id}-delay`}
                                                    type="number"
                                                    value={rule.crawlDelay ?? ''}
                                                    onChange={(e) =>
                                                        updateRule(rule.id, {
                                                            crawlDelay: e.target.value
                                                                ? parseInt(e.target.value, 10)
                                                                : undefined,
                                                        })
                                                    }
                                                    className="field font-mono"
                                                    placeholder="Optional"
                                                    min={0}
                                                    max={120}
                                                />
                                                <span className="block text-gray-600">
                                                    Google ignores this directive
                                                </span>
                                            </label>
                                        </div>
                                    )}
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>
                <button type="button" onClick={addRule} className="btn-secondary">
                    Add rule
                </button>

                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="text-lg font-semibold text-ink">Sitemaps</h3>
                        <button type="button" onClick={addSitemap} className="link-action">
                            Add sitemap
                        </button>
                    </div>
                    {config.sitemaps.length === 0 && <p className="text-gray-600">No sitemaps added</p>}
                    {config.sitemaps.map((sitemap, index) => (
                        <div key={index} className="flex items-center gap-3">
                            <input
                                type="url"
                                aria-label={`Sitemap URL ${index + 1}`}
                                value={sitemap}
                                onChange={(e) => updateSitemap(index, e.target.value)}
                                className="field min-w-0 flex-1 font-mono"
                                placeholder="https://example.com/sitemap.xml"
                            />
                            <button
                                type="button"
                                aria-label={`Remove sitemap URL ${index + 1}`}
                                onClick={() => removeSitemap(index)}
                                className="link-action"
                            >
                                Remove
                            </button>
                        </div>
                    ))}
                </div>
            </Leaf>

            <Leaf
                title="robots.txt"
                actions={
                    <>
                        <button type="button" onClick={downloadFile} className="link-action">
                            Download robots.txt
                        </button>
                        <CopyAction text={output} what="robots.txt" />
                    </>
                }
            >
                <pre className="ruled wrap-anywhere whitespace-pre-wrap select-all">{output}</pre>
                {warnings.length > 0 && (
                    <ErrorSlip>
                        <ul aria-live="polite" className="space-y-1">
                            {warnings.map((warning) => (
                                <li key={warning}>{warning}</li>
                            ))}
                        </ul>
                    </ErrorSlip>
                )}
                <p className="text-gray-600">
                    Place the file at your site root, such as{' '}
                    <code className="font-mono break-all">https://example.com/robots.txt</code>. It is a request, not
                    access control: some bots, including some user-triggered AI fetchers, may ignore it
                </p>
            </Leaf>
        </Spread>
    );
}
