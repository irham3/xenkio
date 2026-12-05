'use client';

import { useId } from 'react';
import {
    Code,
    DownloadSimple,
    Globe,
    Info,
    Question,
    Newspaper,
    Plus,
    ArrowCounterClockwise,
    Trash,
    Warning,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/shared';
import { cn } from '@/lib/utils';
import { GOOGLE_NOTES, PRESETS, SCHEMA_TYPES, getWarnings } from '../lib/schema-utils';
import { useSchemaGenerator } from '../hooks/use-schema-generator';
import { SchemaGeneratorConfig } from '../types';

const CONTROL_CLASS = 'field w-full text-sm';

interface FieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    type?: 'text' | 'url' | 'date';
    multiline?: boolean;
}

function Field({ label, value, onChange, placeholder, type = 'text', multiline = false }: FieldProps) {
    const id = useId();
    return (
        <div className="space-y-2 min-w-0">
            <label htmlFor={id} className="text-xs font-semibold text-gray-600">
                {label}
            </label>
            {multiline ? (
                <textarea
                    id={id}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={cn(CONTROL_CLASS, 'min-h-20 py-2 resize-y')}
                    placeholder={placeholder}
                />
            ) : (
                <input
                    id={id}
                    type={type}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={cn(CONTROL_CLASS, 'h-10', type === 'url' && 'font-mono')}
                    placeholder={placeholder}
                />
            )}
        </div>
    );
}

export function SchemaGenerator() {
    const { config, output, updateField, setSchemaType, addFaq, removeFaq, updateFaq, resetConfig, downloadFile } =
        useSchemaGenerator();

    const type = config.schemaType;
    const warnings = getWarnings(config);
    const bind = (field: Exclude<keyof SchemaGeneratorConfig, 'schemaType' | 'faqs'>) => ({
        value: config[field],
        onChange: (value: string) => updateField(field, value),
    });

    return (
        <div className="w-full space-y-8">
            <div className="panel p-6 md:p-8">
                <h3 className="text-lg font-semibold text-ink mb-4">Quick presets</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {PRESETS.map((preset) => (
                        <button
                            key={preset.label}
                            onClick={() => setSchemaType(preset.schemaType)}
                            className="p-3 rounded-xl border-2 border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 transition-colors cursor-pointer text-left group"
                        >
                            <span className="text-sm font-semibold text-ink block group-hover:text-primary transition-colors">
                                {preset.label}
                            </span>
                            <span className="text-xs text-gray-600 mt-1 block leading-snug">{preset.description}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6 min-w-0">
                    <div className="panel p-6 md:p-8">
                        <h3 className="text-lg font-semibold text-ink mb-6 flex items-center gap-2">
                            <Code className="h-5 w-5 text-primary" weight="duotone" />
                            Schema type
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {SCHEMA_TYPES.map((type) => (
                                <button
                                    key={type.value}
                                    type="button"
                                    onClick={() => setSchemaType(type.value)}
                                    aria-pressed={config.schemaType === type.value}
                                    className={cn(
                                        'p-3 rounded-xl border-2 text-left transition-colors cursor-pointer',
                                        config.schemaType === type.value
                                            ? 'border-primary-400 bg-primary-50/50'
                                            : 'border-gray-100 hover:border-gray-200',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'text-sm font-semibold block',
                                            config.schemaType === type.value ? 'text-primary-800' : 'text-ink',
                                        )}
                                    >
                                        {type.label}
                                    </span>
                                    <span className="text-xs text-gray-600 mt-1 block leading-snug">
                                        {type.description}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {type !== 'faq' && (
                        <div className="panel p-6 md:p-8 space-y-5">
                            <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                                {type === 'article' ? (
                                    <Newspaper className="h-5 w-5 text-primary" weight="duotone" />
                                ) : (
                                    <Globe className="h-5 w-5 text-primary" weight="duotone" />
                                )}
                                Fields
                            </h3>

                            {type === 'article' ? (
                                <Field
                                    label="Headline"
                                    {...bind('headline')}
                                    placeholder="How to Improve Technical SEO"
                                />
                            ) : (
                                <Field label="Name" {...bind('name')} placeholder="Acme Digital Studio" />
                            )}
                            <Field
                                label="Description"
                                {...bind('description')}
                                multiline
                                placeholder="Describe your page, site or organization"
                            />
                            <Field label="URL" type="url" {...bind('url')} placeholder="https://example.com" />

                            {type === 'organization' && (
                                <Field
                                    label="Logo URL"
                                    type="url"
                                    {...bind('image')}
                                    placeholder="https://example.com/logo.png"
                                />
                            )}

                            {type === 'website' && (
                                <Field
                                    label="Search URL template (optional)"
                                    type="url"
                                    {...bind('searchUrl')}
                                    placeholder="https://example.com/search?q={search_term_string}"
                                />
                            )}

                            {type === 'article' && (
                                <>
                                    <Field
                                        label="Image URL"
                                        type="url"
                                        {...bind('image')}
                                        placeholder="https://example.com/image.jpg"
                                    />
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <Field label="Author name" {...bind('authorName')} placeholder="Jane Doe" />
                                        <Field
                                            label="Author URL"
                                            type="url"
                                            {...bind('authorUrl')}
                                            placeholder="https://example.com/jane"
                                        />
                                    </div>
                                    <Field label="Publisher name" {...bind('publisherName')} placeholder="Acme Media" />
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <Field label="Date published" type="date" {...bind('datePublished')} />
                                        <Field label="Date modified" type="date" {...bind('dateModified')} />
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {config.schemaType === 'faq' && (
                        <div className="panel p-6 md:p-8">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                                    <Question className="h-5 w-5 text-primary" weight="duotone" />
                                    FAQ items
                                </h3>
                                <Button
                                    onClick={addFaq}
                                    variant="outline"
                                    className="rounded-xl border-gray-200 hover:bg-primary-50 hover:text-primary hover:border-primary-200 cursor-pointer"
                                >
                                    <Plus className="h-4 w-4 mr-1" weight="duotone" />
                                    Add FAQ
                                </Button>
                            </div>

                            <div className="space-y-4">
                                {config.faqs.map((item, index) => (
                                    <div key={item.id} className="border border-gray-200 rounded-xl p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-semibold text-primary bg-primary-50 px-2 py-1 rounded-lg">
                                                Item {index + 1}
                                            </span>
                                            {config.faqs.length > 1 && (
                                                <button
                                                    type="button"
                                                    aria-label={`Remove FAQ item ${index + 1}`}
                                                    onClick={() => removeFaq(item.id)}
                                                    className="p-1.5 rounded-lg text-gray-600 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer"
                                                >
                                                    <Trash className="h-3.5 w-3.5" weight="duotone" />
                                                </button>
                                            )}
                                        </div>
                                        <Field
                                            label="Question"
                                            value={item.question}
                                            onChange={(value) => updateFaq(item.id, 'question', value)}
                                            placeholder="How long does setup take?"
                                        />
                                        <Field
                                            label="Answer"
                                            multiline
                                            value={item.answer}
                                            onChange={(value) => updateFaq(item.id, 'answer', value)}
                                            placeholder="Most teams finish setup in one afternoon."
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="panel p-6 md:p-8">
                        <h3 className="text-lg font-semibold text-ink flex items-center gap-2 mb-2">
                            <Info className="h-5 w-5 text-primary" weight="duotone" />
                            Google Search
                        </h3>
                        <p className="text-sm text-gray-600 leading-relaxed">{GOOGLE_NOTES[type]}</p>
                    </div>
                </div>

                <div className="space-y-6 min-w-0">
                    <div className="panel p-6 md:p-8 lg:sticky lg:top-24">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                            <h3 className="text-lg font-semibold text-ink">Generated JSON-LD</h3>
                            <div className="flex items-center gap-2">
                                <Button onClick={resetConfig} variant="outline">
                                    <ArrowCounterClockwise className="h-3.5 w-3.5 mr-1" weight="duotone" />
                                    Reset
                                </Button>
                                <CopyButton value={output} label="Copy" className="min-h-11 rounded-full" />
                            </div>
                        </div>

                        <div
                            role="region"
                            aria-label="Schema JSON-LD preview"
                            className="bg-ink rounded-xl p-5 overflow-auto max-h-[60vh]"
                        >
                            <pre className="font-mono text-sm text-gray-100 whitespace-pre-wrap wrap-anywhere leading-relaxed select-all">
                                {output}
                            </pre>
                        </div>

                        {warnings.length > 0 && (
                            <ul
                                aria-live="polite"
                                className="mt-4 space-y-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed"
                            >
                                {warnings.map((warning) => (
                                    <li key={warning} className="flex items-start gap-2">
                                        <Warning className="h-4 w-4 shrink-0" weight="duotone" />
                                        {warning}
                                    </li>
                                ))}
                            </ul>
                        )}

                        <Button
                            onClick={downloadFile}
                            className={cn(
                                'w-full mt-4 h-12 rounded-xl font-semibold text-base cursor-pointer',
                                'bg-ink hover:bg-primary-900 text-white transition-colors',
                            )}
                        >
                            <DownloadSimple className="h-5 w-5 mr-2" weight="duotone" />
                            Download schema-markup.html
                        </Button>

                        <p className="text-xs text-gray-600 mt-3 leading-relaxed">
                            Paste into your page, then test it with the Schema Markup Validator or Google Rich Results
                            Test
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
