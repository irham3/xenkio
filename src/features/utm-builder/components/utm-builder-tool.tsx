'use client';

import { useId } from 'react';
import { NoteSlip, Leaf, Spread } from '@/components/tools/spread';
import { CopyAction, PresetRow } from '@/features/box-shadow/components/css-sheet';
import { UTMParams } from '../types';
import { UTM_PRESETS, parseBaseUrl } from '../lib/utm-utils';
import { useUtmBuilder } from '../hooks/use-utm-builder';

const FIELD_CONFIG: Array<{ key: keyof UTMParams; label: string; placeholder: string; required?: boolean }> = [
    {
        key: 'source',
        label: 'Source',
        placeholder: 'google, instagram, newsletter',
        required: true,
    },
    {
        key: 'medium',
        label: 'Medium',
        placeholder: 'cpc, social, email',
        required: true,
    },
    {
        key: 'campaign',
        label: 'Campaign',
        placeholder: 'spring_sale_2026',
        required: true,
    },
    {
        key: 'term',
        label: 'Term (optional)',
        placeholder: 'running-shoes',
    },
    {
        key: 'content',
        label: 'Content (optional)',
        placeholder: 'banner_a, cta_button',
    },
    {
        key: 'id',
        label: 'Campaign ID (optional)',
        placeholder: 'abc.123',
    },
];

export function UTMBuilderTool() {
    const { state, fullUrl, queryString, updateBaseUrl, updateParam, applyPreset, download } = useUtmBuilder();

    const fieldId = useId();
    const isBaseValid = parseBaseUrl(state.baseUrl) !== null;
    const missingFields = [
        ...(isBaseValid ? [] : ['a valid http(s) base URL']),
        ...FIELD_CONFIG.filter((field) => field.required && !state.params[field.key].trim()).map((field) => field.key),
    ];

    return (
        <Spread
            toolbar={
                <div className="flex flex-wrap items-center gap-x-5">
                    <span className="text-ink">Quick presets</span>
                    <PresetRow
                        names={UTM_PRESETS.map((preset) => preset.label)}
                        onPick={(index) => applyPreset(UTM_PRESETS[index].params)}
                    />
                </div>
            }
        >
            <Leaf title="Your link">
                <label htmlFor={`${fieldId}-base`} className="block space-y-1">
                    <span className="text-ink">Base URL</span>
                    <input
                        id={`${fieldId}-base`}
                        type="text"
                        inputMode="url"
                        aria-invalid={Boolean(state.baseUrl.trim()) && !isBaseValid}
                        value={state.baseUrl}
                        onChange={(event) => updateBaseUrl(event.target.value)}
                        className="field font-mono"
                        placeholder="https://example.com/landing-page"
                    />
                    <span className="text-gray-600">utm_ parameters already in it are replaced</span>
                </label>
                <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    {FIELD_CONFIG.map((field) => (
                        <label key={field.key} htmlFor={`${fieldId}-${field.key}`} className="block space-y-1">
                            <span className="text-ink">
                                {field.label}
                                {field.required ? <span className="text-error-600"> *</span> : null}
                            </span>
                            <input
                                id={`${fieldId}-${field.key}`}
                                type="text"
                                required={field.required}
                                value={state.params[field.key]}
                                onChange={(event) => updateParam(field.key, event.target.value)}
                                className="field"
                                placeholder={field.placeholder}
                            />
                        </label>
                    ))}
                </div>
            </Leaf>

            <Leaf
                title="Generated URL"
                actions={
                    <>
                        {fullUrl && (
                            <button type="button" onClick={download} className="link-action">
                                Download URL (.txt)
                            </button>
                        )}
                        <CopyAction text={fullUrl} what="URL" />
                    </>
                }
            >
                <pre className="ruled break-all whitespace-pre-wrap select-all">
                    {fullUrl || <span className="text-gray-600">The tagged URL appears here</span>}
                </pre>
                {missingFields.length > 0 && <NoteSlip>Still needed: {missingFields.join(', ')}</NoteSlip>}
                <div className="space-y-1">
                    <h3 className="font-semibold text-ink">Preview query string</h3>
                    <p className="font-mono text-[0.9375rem] break-all text-gray-600">
                        {queryString || 'utm_source=&utm_medium=&utm_campaign='}
                    </p>
                </div>
            </Leaf>
        </Spread>
    );
}
