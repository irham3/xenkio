'use client';

import { useCallback, useMemo, useState } from 'react';
import { CaretRight } from '@phosphor-icons/react/dist/ssr';
import {
    ChoiceGroup,
    ColorField,
    FIELD,
    NumberField,
    MoreSettings,
    SettingGroup,
    SliderField,
    SpotPicker,
    SwitchField,
    TextField,
    spotLabel,
} from '@/features/pdf-overlay/components/controls';
import { OverlayWorkspace } from '@/features/pdf-overlay/components/overlay-workspace';
import { PageNumbersScene } from '@/features/pdf-overlay/components/page-numbers-scene';
import { unsupportedCharacters, type FontChoice } from '@/features/pdf-overlay/lib/draw';
import { baseName, todayLabel, type NumberFormat } from '@/features/pdf-overlay/lib/labels';
import { RANGE_HINT, parsePageRange, selectedPages } from '@/features/pdf-overlay/lib/page-range';
import type { StampResult } from '@/features/pdf-overlay/lib/stamp';
import {
    DEFAULT_SETTINGS,
    EDGE_SPOTS,
    numberStamper,
    typedText,
    type EdgeSpot,
    type NumberSettings,
} from '../lib/plan';

const FORMATS: { value: NumberFormat; label: string }[] = [
    { value: 'n', label: '1, 2, 3' },
    { value: 'page-n', label: 'Page 1' },
    { value: 'n-of-total', label: '1 of 12' },
    { value: 'page-n-of-total', label: 'Page 1 of 12' },
    { value: 'roman-lower', label: 'i, ii, iii' },
    { value: 'roman-upper', label: 'I, II, III' },
    { value: 'custom', label: 'Your own pattern' },
];

const FONTS: { value: FontChoice; label: string }[] = [
    { value: 'sans', label: 'Sans' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Mono' },
];

const TOKENS_HINT = '{n} is the page number, {total} the last number, {file} the file name and {date} today.';

const outputName = (file: File) => `${baseName(file.name)}-numbered.pdf`;
const describeResult = ({ pageCount, stampedPages }: StampResult) =>
    stampedPages === pageCount
        ? `All ${pageCount} ${pageCount === 1 ? 'page' : 'pages'} done`
        : `${stampedPages} of ${pageCount} pages done`;

/** Why the settings cannot be applied yet, or null. */
function problemWith(settings: NumberSettings): string | null {
    const range = parsePageRange(settings.pages);
    if (!range.ok) return `Pages to number: ${range.error}.`;
    const hasText = Object.values(settings.text).some((value) => value.trim());
    if (!settings.showNumbers && !settings.bates && !hasText) {
        return 'Turn on page numbers or Bates numbering, or type some header or footer text.';
    }
    if (settings.showNumbers && settings.format === 'custom' && !settings.template.trim()) {
        return 'Type a pattern for the page numbers, for example {n} / {total}.';
    }
    const missing = unsupportedCharacters(typedText(settings));
    if (missing.length) {
        return `The built-in PDF fonts cover Latin letters only. Remove ${missing.slice(0, 6).join(' ')} to continue.`;
    }
    return null;
}

export function PageNumbersTool() {
    const [settings, setSettings] = useState<NumberSettings>(DEFAULT_SETTINGS);
    const [date] = useState(() => todayLabel());
    const update = useCallback((patch: Partial<NumberSettings>) => setSettings((old) => ({ ...old, ...patch })), []);
    const setText = (spot: EdgeSpot, value: string) => update({ text: { ...settings.text, [spot]: value } });

    const problem = problemWith(settings);
    const prepare = useMemo(() => (problem ? null : numberStamper(settings, date)), [settings, date, problem]);
    const range = useMemo(() => parsePageRange(settings.pages), [settings.pages]);
    const pagesFor = useCallback(
        (pageCount: number) => (range.ok ? selectedPages(range.runs, pageCount) : []),
        [range],
    );
    const changed = JSON.stringify(settings) !== JSON.stringify(DEFAULT_SETTINGS);
    const filledSpots = EDGE_SPOTS.filter((spot) => settings.text[spot].trim());

    return (
        <OverlayWorkspace
            scene={<PageNumbersScene />}
            prepare={prepare}
            problem={problem}
            pagesFor={pagesFor}
            settingsTitle="Set numbers"
            onReset={changed ? () => setSettings(DEFAULT_SETTINGS) : undefined}
            outputName={outputName}
            zipName="numbered-pdfs.zip"
            describeResult={describeResult}
            settings={
                <div className="space-y-5">
                    <SettingGroup>
                        <SwitchField
                            label="Page numbers"
                            checked={settings.showNumbers}
                            onChange={(showNumbers) => update({ showNumbers })}
                        />
                        {settings.showNumbers && (
                            <>
                                <div className="space-y-2">
                                    <label htmlFor="number-format" className="block text-sm font-medium text-gray-700">
                                        Format
                                    </label>
                                    <select
                                        id="number-format"
                                        value={settings.format}
                                        onChange={(event) => update({ format: event.target.value as NumberFormat })}
                                        className={FIELD}
                                    >
                                        {FORMATS.map((format) => (
                                            <option key={format.value} value={format.value}>
                                                {format.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {settings.format === 'custom' && (
                                    <TextField
                                        label="Pattern"
                                        value={settings.template}
                                        onChange={(template) => update({ template })}
                                        hint={TOKENS_HINT}
                                    />
                                )}
                                <div className="flex items-start gap-5">
                                    <SpotPicker
                                        legend="Position"
                                        value={settings.position}
                                        spots={EDGE_SPOTS}
                                        marked={filledSpots}
                                        onChange={(position) => update({ position })}
                                    />
                                    <div className="min-w-0 flex-1 space-y-4">
                                        <p className="pt-7 text-sm text-gray-700">{spotLabel(settings.position)}</p>
                                        <NumberField
                                            label="Start at"
                                            value={settings.start}
                                            min={0}
                                            max={99999}
                                            onChange={(start) => update({ start })}
                                        />
                                    </div>
                                </div>
                                <SwitchField
                                    label="Match the viewer’s page numbers"
                                    hint="Writes the numbers into the PDF, so the page box in a viewer shows them too."
                                    checked={settings.pageLabels}
                                    onChange={(pageLabels) => update({ pageLabels })}
                                />
                            </>
                        )}
                    </SettingGroup>

                    <SettingGroup>
                        <TextField
                            label="Pages to number"
                            value={settings.pages}
                            placeholder="All pages"
                            inputMode="text"
                            onChange={(pages) => update({ pages })}
                            error={range.ok ? null : RANGE_HINT}
                            hint="For example 2- skips the cover. The first chosen page gets the start number."
                        />
                        <SwitchField
                            label="Leave blank pages unnumbered"
                            hint="Blank pages still count. Scanned blank sheets are images, so they are numbered."
                            checked={settings.skipBlank}
                            onChange={(skipBlank) => update({ skipBlank })}
                        />
                    </SettingGroup>

                    <SettingGroup>
                        <details className="group space-y-4" open={filledSpots.length > 0 || undefined}>
                            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                                <CaretRight
                                    className="size-4 text-gray-600 transition-transform group-open:rotate-90"
                                    weight="bold"
                                    aria-hidden="true"
                                />
                                Header and footer text
                                {filledSpots.length > 0 && (
                                    <span className="ml-auto text-xs font-normal text-gray-600">
                                        <span className="font-mono">{filledSpots.length}</span> filled
                                    </span>
                                )}
                            </summary>
                            <p className="text-xs text-gray-600">{TOKENS_HINT}</p>
                            {EDGE_SPOTS.map((spot) => (
                                <TextField
                                    key={spot}
                                    label={`${spot.startsWith('top') ? 'Header' : 'Footer'} ${spotLabel(spot).split(' ')[1]}`}
                                    value={settings.text[spot]}
                                    onChange={(value) => setText(spot, value)}
                                />
                            ))}
                        </details>
                    </SettingGroup>

                    <SettingGroup>
                        <SwitchField
                            label="Bates numbering"
                            hint="A prefix and a counter on each page, for legal and audit files."
                            checked={settings.bates}
                            onChange={(bates) => update({ bates })}
                        />
                        {settings.bates && (
                            <>
                                <TextField
                                    label="Prefix"
                                    value={settings.batesPrefix}
                                    maxLength={40}
                                    onChange={(batesPrefix) => update({ batesPrefix })}
                                />
                                <div className="grid grid-cols-2 gap-3">
                                    <NumberField
                                        label="Digits"
                                        value={settings.batesDigits}
                                        min={1}
                                        max={12}
                                        onChange={(batesDigits) => update({ batesDigits })}
                                    />
                                    <NumberField
                                        label="First number"
                                        value={settings.batesStart}
                                        min={0}
                                        max={999999999}
                                        onChange={(batesStart) => update({ batesStart })}
                                    />
                                </div>
                                <SpotPicker
                                    legend="Bates position"
                                    value={settings.batesPosition}
                                    spots={EDGE_SPOTS}
                                    onChange={(batesPosition) => update({ batesPosition })}
                                />
                                <SwitchField
                                    label="Continue across files"
                                    hint="With several PDFs, each one carries on from the number before it."
                                    checked={settings.batesContinue}
                                    onChange={(batesContinue) => update({ batesContinue })}
                                />
                            </>
                        )}
                    </SettingGroup>

                    <MoreSettings label="Style: font, size, colour">
                        <ChoiceGroup
                            legend="Font"
                            value={settings.font}
                            options={FONTS}
                            onChange={(font) => update({ font })}
                        />
                        <SwitchField label="Bold" checked={settings.bold} onChange={(bold) => update({ bold })} />
                        <SliderField
                            label="Size"
                            value={settings.size}
                            display={`${settings.size}\u00A0pt`}
                            min={6}
                            max={36}
                            onChange={(size) => update({ size })}
                        />
                        <SliderField
                            label="Distance from edge"
                            value={settings.margin}
                            display={`${settings.margin}\u00A0pt`}
                            min={8}
                            max={96}
                            step={2}
                            onChange={(margin) => update({ margin })}
                        />
                        <ColorField label="Colour" value={settings.color} onChange={(color) => update({ color })} />
                    </MoreSettings>
                </div>
            }
        />
    );
}
