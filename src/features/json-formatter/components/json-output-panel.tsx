'use client';

import { useMemo } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { JsonHighlighter } from '@/components/shared/json-highlighter';
import { ErrorSlip, Example, Leaf } from '@/components/tools/spread';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { HIGHLIGHT_LIMIT } from '../constants';
import { parseJson } from '../lib/json-parse';
import { jsonToTypeScript } from '../lib/json-utils';
import type { JsonFormatterResult, JsonFormatterStats, JsonView } from '../types';
import { JsonGraphView } from './json-graph-view';

interface JsonOutputPanelProps {
    json: string;
    view: JsonView;
    result: JsonFormatterResult | null;
    stats: JsonFormatterStats | null;
    error: string | null;
    onDownload: () => void;
    onTry: (json: string) => void;
}

const TITLES: Record<JsonView, string> = {
    format: 'Readable',
    minify: 'One line',
    graph: 'Tree',
    typescript: 'TypeScript types',
};

const EXAMPLE = '{"order":1042,"paid":true}';

export function JsonOutputPanel({ json, view, result, stats, error, onDownload, onTry }: JsonOutputPanelProps) {
    const filled = json.trim() !== '';

    const tree = useMemo(() => {
        if (view !== 'graph' || !filled) return null;
        try {
            return parseJson(json);
        } catch {
            return null;
        }
    }, [view, filled, json]);

    const typeScript = useMemo(
        () => (view === 'typescript' && filled ? jsonToTypeScript(json) : ''),
        [view, filled, json],
    );

    const formatted = filled && result?.isValid ? result.formatted : '';
    const isText = view === 'format' || view === 'minify';

    return (
        <Leaf
            title={TITLES[view]}
            actions={
                error ? null : view === 'typescript' ? (
                    typeScript && <CopyButton value={typeScript} variant="default" />
                ) : isText && formatted ? (
                    <>
                        <button type="button" onClick={onDownload} className="link-action">
                            <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                            Download
                        </button>
                        <CopyButton value={formatted} variant="default" />
                    </>
                ) : null
            }
            foot={
                isText && formatted && stats
                    ? `Valid. ${formatSize(stats.originalSize)} became ${formatSize(stats.formattedSize)}`
                    : null
            }
        >
            {!filled ? (
                <Example from={EXAMPLE} to={'{\n  "order": 1042,\n  "paid": true\n}'} onTry={() => onTry(EXAMPLE)} />
            ) : error ? (
                <>
                    <ErrorSlip>{error}</ErrorSlip>
                    <p className="text-gray-600">Fix that spot and the output comes back</p>
                </>
            ) : view === 'graph' ? (
                <div className="h-[28rem] overflow-hidden">{tree !== null && <JsonGraphView data={tree} />}</div>
            ) : (
                <pre tabIndex={0} aria-label="Output" className="ruled max-h-[24rem] break-all whitespace-pre-wrap">
                    {view === 'typescript' ? (
                        typeScript
                    ) : formatted.length <= HIGHLIGHT_LIMIT ? (
                        <JsonHighlighter json={formatted} />
                    ) : (
                        formatted
                    )}
                </pre>
            )}
        </Leaf>
    );
}
