'use client';

import { useRef } from 'react';
import { JsonHighlighter } from '@/components/shared/json-highlighter';
import { Leaf } from '@/components/tools/spread';
import { cn } from '@/lib/utils';
import { HIGHLIGHT_LIMIT, SAMPLE_JSON } from '../constants';

interface JsonInputPanelProps {
    json: string;
    onChange: (json: string) => void;
}

const TEXT = 'ruled absolute inset-0 max-h-none break-all whitespace-pre-wrap';

export function JsonInputPanel({ json, onChange }: JsonInputPanelProps) {
    const colours = useRef<HTMLDivElement>(null);
    const highlighted = json.length > 0 && json.length <= HIGHLIGHT_LIMIT;

    return (
        <Leaf
            title="Paste JSON"
            htmlFor="json-input"
            actions={
                !json.trim() && (
                    <button type="button" onClick={() => onChange(SAMPLE_JSON)} className="link-action">
                        Use the sample
                    </button>
                )
            }
        >
            {/* The coloured copy lies over a transparent field, so both must scroll as one. */}
            <div className="relative h-[24rem]">
                <textarea
                    id="json-input"
                    value={json}
                    onScroll={(event) => {
                        colours.current?.scrollTo(event.currentTarget.scrollLeft, event.currentTarget.scrollTop);
                    }}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder='Paste JSON, for example {"name": "Xenkio"}'
                    spellCheck={false}
                    className={cn(TEXT, 'h-full [field-sizing:fixed]', highlighted && 'text-transparent caret-ink')}
                />
                {highlighted && (
                    <div
                        ref={colours}
                        aria-hidden="true"
                        className={cn(TEXT, 'pointer-events-none overflow-hidden bg-none')}
                    >
                        <JsonHighlighter json={json} />
                    </div>
                )}
            </div>
        </Leaf>
    );
}
