'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';
import { Choices, NoteSlip, Leaf, Spread } from '@/components/tools/spread';
import { CopyAction, PresetRow } from '@/features/box-shadow/components/css-sheet';
import { GOOGLE_NOTES, PRESETS, SCHEMA_TYPES, getWarnings } from '../lib/schema-utils';
import { useSchemaGenerator } from '../hooks/use-schema-generator';
import { SchemaGeneratorConfig } from '../types';

const CONTROL_CLASS = 'field';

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
        <div className="min-w-0 space-y-1">
            <label htmlFor={id} className="text-ink">
                {label}
            </label>
            {multiline ? (
                <textarea
                    id={id}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={cn(CONTROL_CLASS, 'min-h-20 resize-y')}
                    placeholder={placeholder}
                />
            ) : (
                <input
                    id={id}
                    type={type}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={cn(CONTROL_CLASS, type === 'url' && 'font-mono')}
                    placeholder={placeholder}
                />
            )}
        </div>
    );
}

export function SchemaGenerator() {
    const { config, output, updateField, setSchemaType, addFaq, removeFaq, updateFaq, downloadFile } =
        useSchemaGenerator();

    const type = config.schemaType;
    const choiceName = useId();
    const warnings = getWarnings(config);
    const bind = (field: Exclude<keyof SchemaGeneratorConfig, 'schemaType' | 'faqs'>) => ({
        value: config[field],
        onChange: (value: string) => updateField(field, value),
    });

    return (
        <Spread
            toolbar={
                <div className="flex flex-wrap items-center gap-x-6">
                    <Choices
                        legend="Schema type"
                        name={choiceName}
                        value={type}
                        options={SCHEMA_TYPES}
                        onChange={setSchemaType}
                    />
                    <PresetRow
                        names={PRESETS.map((preset) => preset.label)}
                        onPick={(index) => setSchemaType(PRESETS[index].schemaType)}
                    />
                </div>
            }
        >
            <Leaf title={SCHEMA_TYPES.find((option) => option.value === type)?.description ?? 'Fields'}>
                <div className="space-y-4">
                    {type !== 'faq' && (
                        <>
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
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <Field label="Author name" {...bind('authorName')} placeholder="Jane Doe" />
                                        <Field
                                            label="Author URL"
                                            type="url"
                                            {...bind('authorUrl')}
                                            placeholder="https://example.com/jane"
                                        />
                                    </div>
                                    <Field label="Publisher name" {...bind('publisherName')} placeholder="Acme Media" />
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <Field label="Date published" type="date" {...bind('datePublished')} />
                                        <Field label="Date modified" type="date" {...bind('dateModified')} />
                                    </div>
                                </>
                            )}
                        </>
                    )}

                    {type === 'faq' && (
                        <>
                            {config.faqs.map((item, index) => (
                                <div key={item.id} className="space-y-2 border-t border-dashed border-gray-300 pt-2">
                                    <div className="flex items-center justify-between gap-3">
                                        <h3 className="font-semibold text-ink">Item {index + 1}</h3>
                                        {config.faqs.length > 1 && (
                                            <button
                                                type="button"
                                                aria-label={`Remove FAQ item ${index + 1}`}
                                                onClick={() => removeFaq(item.id)}
                                                className="link-action"
                                            >
                                                Remove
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
                            <button type="button" onClick={addFaq} className="btn-secondary">
                                Add FAQ
                            </button>
                        </>
                    )}
                </div>
                <p className="text-gray-600">{GOOGLE_NOTES[type]}</p>
            </Leaf>

            <Leaf
                title="JSON-LD"
                actions={
                    <>
                        <button type="button" onClick={downloadFile} className="link-action">
                            Download schema-markup.html
                        </button>
                        <CopyAction text={output} what="JSON-LD" />
                    </>
                }
            >
                <div role="region" aria-label="Schema JSON-LD preview">
                    <pre className="ruled wrap-anywhere whitespace-pre-wrap select-all">{output}</pre>
                </div>
                {warnings.length > 0 && (
                    <NoteSlip>
                        <ul className="space-y-1">
                            {warnings.map((warning) => (
                                <li key={warning}>{warning}</li>
                            ))}
                        </ul>
                    </NoteSlip>
                )}
                <p className="text-gray-600">
                    Paste into your page, then test it with the Schema Markup Validator or Google Rich Results Test
                </p>
            </Leaf>
        </Spread>
    );
}
