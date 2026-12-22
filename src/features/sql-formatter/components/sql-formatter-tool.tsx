'use client';

import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { CopyButton } from '@/components/shared';
import { ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { SAMPLE_SQL, SQL_LANGUAGES, KEYWORD_CASES, INDENT_STYLES, INDENTATIONS } from '../constants';
import { formatSql } from '../lib/sql-utils';
import type { SqlFormatterOptions, SqlFormatterResult, SqlFormatterStats } from '../types';

interface SqlFormatterToolProps {
    options: SqlFormatterOptions;
    updateOption: <K extends keyof SqlFormatterOptions>(key: K, value: SqlFormatterOptions[K]) => void;
    result: SqlFormatterResult | null;
    stats: SqlFormatterStats | null;
    isFormatting: boolean;
    validationError: string | null;
    onFormat: () => void;
    onLoadSample: (sql: string) => void;
}

const EXAMPLE = 'select id, name from users where id = 1';

interface SettingProps {
    label: string;
    value: string;
    options: readonly { id: string; label: string }[];
    onChange: (id: string) => void;
}

function Setting({ label, value, options, onChange }: SettingProps) {
    return (
        <label className="flex min-w-0 flex-col gap-1 font-medium text-ink">
            {label}
            <select value={value} onChange={(event) => onChange(event.target.value)} className="field">
                {options.map((option) => (
                    <option key={option.id} value={option.id}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

export function SqlFormatterTool({
    options,
    updateOption,
    result,
    stats,
    isFormatting,
    validationError,
    onFormat,
    onLoadSample,
}: SqlFormatterToolProps) {
    const formatted = result?.isValid ? result.formatted : '';
    const change = stats && stats.originalSize > 0 ? (stats.formattedSize / stats.originalSize - 1) * 100 : 0;

    const handleDownload = () => {
        const url = URL.createObjectURL(new Blob([formatted], { type: 'text/sql' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `formatted-${Date.now()}.sql`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success('SQL file downloaded');
    };

    return (
        <Spread>
            <Leaf
                title="Your query"
                htmlFor="sql-input"
                actions={
                    <button type="button" onClick={() => onLoadSample(SAMPLE_SQL)} className="link-action">
                        Use the sample
                    </button>
                }
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Setting
                        label="SQL dialect"
                        value={options.language}
                        options={SQL_LANGUAGES}
                        onChange={(id) => {
                            const language = SQL_LANGUAGES.find((entry) => entry.id === id);
                            if (language) updateOption('language', language.id);
                        }}
                    />
                    <Setting
                        label="Keyword case"
                        value={options.keywordCase}
                        options={KEYWORD_CASES}
                        onChange={(id) => {
                            const keywordCase = KEYWORD_CASES.find((entry) => entry.id === id);
                            if (keywordCase) updateOption('keywordCase', keywordCase.id);
                        }}
                    />
                    <Setting
                        label="Indent style"
                        value={options.indentStyle}
                        options={INDENT_STYLES}
                        onChange={(id) => {
                            const style = INDENT_STYLES.find((entry) => entry.id === id);
                            if (style) updateOption('indentStyle', style.id);
                        }}
                    />
                    <Setting
                        label="Indentation"
                        value={options.useTabs ? 'tab' : String(options.tabWidth)}
                        options={INDENTATIONS}
                        onChange={(id) => {
                            const indentation = INDENTATIONS.find((entry) => entry.id === id);
                            if (!indentation) return;
                            updateOption('useTabs', indentation.useTabs);
                            updateOption('tabWidth', indentation.tabWidth);
                        }}
                    />
                </div>
                <textarea
                    id="sql-input"
                    value={options.sql}
                    onChange={(event) => updateOption('sql', event.target.value)}
                    placeholder="Paste SQL, e.g. SELECT * FROM users WHERE id = 1"
                    spellCheck={false}
                    className="ruled"
                />
                <button
                    type="button"
                    onClick={onFormat}
                    disabled={!options.sql.trim() || isFormatting}
                    className="btn-primary self-start"
                >
                    Format SQL
                </button>
            </Leaf>
            <Leaf
                title="Formatted"
                actions={
                    formatted && (
                        <>
                            <button type="button" onClick={handleDownload} className="btn-secondary px-4">
                                <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                                Download
                            </button>
                            <CopyButton value={formatted} />
                        </>
                    )
                }
                foot={
                    formatted &&
                    stats &&
                    `${stats.originalSize.toLocaleString()} bytes became ${stats.formattedSize.toLocaleString()} (${change > 0 ? '+' : ''}${change.toFixed(1)}%), ${result?.executionTime?.toFixed(2)} ms`
                }
            >
                {validationError ? (
                    <ErrorSlip>{validationError}</ErrorSlip>
                ) : formatted ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-words whitespace-pre-wrap">
                        {formatted}
                    </pre>
                ) : (
                    <Example
                        from={EXAMPLE}
                        to={formatSql(
                            EXAMPLE,
                            options.language,
                            options.tabWidth,
                            options.useTabs,
                            options.keywordCase,
                            options.indentStyle,
                        )}
                        onTry={() => onLoadSample(EXAMPLE)}
                    />
                )}
            </Leaf>
        </Spread>
    );
}
