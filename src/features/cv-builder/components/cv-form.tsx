'use client';

import { useId } from 'react';
import { Plus, Trash } from '@phosphor-icons/react/dist/ssr';
import { emptyEntry, type Cv, type Entry, type Section } from '../lib/data';

function Field({
    label,
    value,
    onChange,
    rows,
    hint,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    /** Given for text over several lines. */
    rows?: number;
    hint?: string;
}) {
    const id = useId();
    const props = { id, value, className: 'field w-full text-sm' };
    return (
        <div className="space-y-1">
            <label htmlFor={id} className="block text-sm text-gray-600">
                {label}
            </label>
            {rows ? (
                <textarea
                    {...props}
                    rows={rows}
                    placeholder={hint}
                    onChange={(event) => onChange(event.target.value)}
                />
            ) : (
                <input {...props} placeholder={hint} onChange={(event) => onChange(event.target.value)} />
            )}
        </div>
    );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <fieldset className="space-y-3 rounded-2xl border border-gray-200 bg-surface p-4">
            <legend className="px-1 text-sm font-semibold text-ink">{title}</legend>
            {children}
        </fieldset>
    );
}

function Remove({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button type="button" onClick={onClick} className="btn-secondary">
            <Trash weight="bold" /> {label}
        </button>
    );
}

function Entries({
    title,
    one,
    heading,
    place,
    list,
    onChange,
}: {
    title: string;
    one: string;
    heading: string;
    place: string;
    list: Entry[];
    onChange: (list: Entry[]) => void;
}) {
    const set = (index: number, key: keyof Entry, value: string) =>
        onChange(list.map((entry, i) => (i === index ? { ...entry, [key]: value } : entry)));
    return (
        <Group title={title}>
            {list.map((entry, index) => (
                <div key={index} className="space-y-2 border-b border-gray-200 pb-3 last:border-0">
                    <Field label={heading} value={entry.heading} onChange={(v) => set(index, 'heading', v)} />
                    <Field label={place} value={entry.place} onChange={(v) => set(index, 'place', v)} />
                    <Field label="Dates" value={entry.dates} onChange={(v) => set(index, 'dates', v)} />
                    <Field
                        label="Details, one point per line"
                        rows={3}
                        value={entry.details}
                        onChange={(v) => set(index, 'details', v)}
                    />
                    <Remove label={`Remove ${one}`} onClick={() => onChange(list.filter((_, i) => i !== index))} />
                </div>
            ))}
            <button type="button" onClick={() => onChange([...list, emptyEntry()])} className="btn-secondary">
                <Plus weight="bold" /> Add {one}
            </button>
        </Group>
    );
}

export function CvForm({ cv, onChange }: { cv: Cv; onChange: (cv: Cv) => void }) {
    const set = <K extends keyof Cv>(key: K, value: Cv[K]) => onChange({ ...cv, [key]: value });
    const setSection = (index: number, key: keyof Section, value: string) =>
        set(
            'sections',
            cv.sections.map((section, i) => (i === index ? { ...section, [key]: value } : section)),
        );

    return (
        <div className="space-y-4">
            <Group title="You">
                <Field label="Full name" value={cv.name} onChange={(v) => set('name', v)} />
                <Field label="Job title" value={cv.headline} onChange={(v) => set('headline', v)} />
                <Field label="Email" value={cv.email} onChange={(v) => set('email', v)} />
                <Field label="Phone" value={cv.phone} onChange={(v) => set('phone', v)} />
                <Field label="City" value={cv.location} onChange={(v) => set('location', v)} />
                <Field label="Links, one per line" rows={2} value={cv.links} onChange={(v) => set('links', v)} />
                <Field label="Profile" rows={4} value={cv.summary} onChange={(v) => set('summary', v)} />
            </Group>
            <Entries
                title="Experience"
                one="job"
                heading="Job title"
                place="Employer and city"
                list={cv.experience}
                onChange={(list) => set('experience', list)}
            />
            <Entries
                title="Education"
                one="school"
                heading="Degree or course"
                place="School and city"
                list={cv.education}
                onChange={(list) => set('education', list)}
            />
            <Group title="Skills">
                <Field
                    label="One group per line"
                    hint="Languages: Indonesian, English"
                    rows={4}
                    value={cv.skills}
                    onChange={(v) => set('skills', v)}
                />
            </Group>
            <Group title="Other sections">
                {cv.sections.map((section, index) => (
                    <div key={index} className="space-y-2 border-b border-gray-200 pb-3 last:border-0">
                        <Field
                            label="Heading"
                            hint="Certificates, projects, volunteering"
                            value={section.heading}
                            onChange={(v) => setSection(index, 'heading', v)}
                        />
                        <Field
                            label="Text"
                            rows={3}
                            value={section.text}
                            onChange={(v) => setSection(index, 'text', v)}
                        />
                        <Remove
                            label="Remove section"
                            onClick={() =>
                                set(
                                    'sections',
                                    cv.sections.filter((_, i) => i !== index),
                                )
                            }
                        />
                    </div>
                ))}
                <button
                    type="button"
                    onClick={() => set('sections', [...cv.sections, { heading: '', text: '' }])}
                    className="btn-secondary"
                >
                    <Plus weight="bold" /> Add section
                </button>
            </Group>
        </div>
    );
}
