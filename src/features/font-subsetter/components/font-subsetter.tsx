'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { FontSubsetterScene } from './font-subsetter-scene';
import { useEffect, useState } from 'react';
import { DownloadSimple, Warning } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { DriveLinkImport } from '@/components/shared';
import { Choices } from '@/components/tools/spread';
import { downloadAll } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { runFontJob } from '../lib/client';
import { codepoints, embedding, fontNames } from '../lib/info';
import { PRESETS, wanted, type Preset } from '../lib/ranges';
import { readFont, writeSfnt, writeWoff, type Font } from '../lib/sfnt';

type Format = 'woff2' | 'woff' | 'sfnt';

const PREVIEW_LIMIT = 600;
const MAX_BYTES = 50 * 1024 * 1024;

const size = (bytes: number) =>
    bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

interface Source {
    file: File;
    font: Font;
}

interface Output {
    blob: Blob;
    name: string;
    characters: number[];
    family: string;
}

export function FontSubsetter() {
    const ready = useDownloaded('font');
    const [source, setSource] = useState<Source | null>(null);
    const [preset, setPreset] = useState<Preset>('latin');
    const [format, setFormat] = useState<Format>('woff2');
    const [text, setText] = useState('');
    const [ranges, setRanges] = useState('');
    const [output, setOutput] = useState<Output | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const family = output?.family;
    useEffect(
        () => () => {
            for (const face of document.fonts) if (face.family === family) document.fonts.delete(face);
        },
        [family],
    );

    const change = <T,>(set: (value: T) => void, value: T) => {
        set(value);
        setOutput(null);
        setError(null);
    };

    const open = async (file: File) => {
        setSource(null);
        setOutput(null);
        setError(null);
        try {
            if (file.size > MAX_BYTES) throw new Error('This file is over 50 MB, too large for a font.');
            setSource({ file, font: await readFont(new Uint8Array(await file.arrayBuffer())) });
        } catch (failure) {
            setError(message(failure));
        }
    };

    // The font shown as itself, before anything is cut from it
    const [specimen, setSpecimen] = useState<{ font: Font; family: string } | null>(null);
    useEffect(() => {
        if (!source) return;
        let face: FontFace | null = null;
        let current = true;
        source.file
            .arrayBuffer()
            .then((bytes) => new FontFace(`source-${crypto.randomUUID()}`, bytes).load())
            .then((loaded) => {
                if (!current) return;
                face = loaded;
                document.fonts.add(loaded);
                setSpecimen({ font: source.font, family: loaded.family });
            })
            // A font the browser will not draw can still be converted.
            .catch(() => undefined);
        return () => {
            current = false;
            if (face) document.fonts.delete(face);
        };
    }, [source]);

    const convert = async () => {
        if (!source) return;
        setBusy(true);
        setOutput(null);
        setError(null);
        try {
            const codes = wanted(preset, text, ranges);
            const font = codes
                ? await readFont(await runFontJob('subset', [writeSfnt(source.font), codes]))
                : source.font;
            const characters = codepoints(font);
            if (!characters.length) throw new Error('The font has none of the characters asked for.');
            const bytes =
                format === 'woff'
                    ? await writeWoff(font)
                    : format === 'woff2'
                      ? await runFontJob('woff2', [writeSfnt(font)])
                      : writeSfnt(font);
            const extension = format === 'sfnt' ? (font.flavor === 0x4f54544f ? 'otf' : 'ttf') : format;
            const base = source.file.name.replace(/\.[^.]+$/, '');
            const name = `${base}${codes ? '-subset' : ''}.${extension}`;
            // Loading the result is also the check that the browser accepts it
            const face = new FontFace(`subset-${crypto.randomUUID()}`, new Uint8Array(bytes));
            document.fonts.add(await face.load());
            setOutput({
                blob: new Blob([new Uint8Array(bytes)], { type: `font/${extension}` }),
                name,
                characters,
                family: face.family,
            });
        } catch (failure) {
            setError(message(failure));
        } finally {
            setBusy(false);
        }
    };

    const dropzone = useDropzone({
        onDrop: (files: File[]) => files[0] && void open(files[0]),
        multiple: false,
        disabled: !ready,
    });

    const names = source && fontNames(source.font);
    const rights = source && embedding(source.font);
    const total = source ? codepoints(source.font).length : 0;

    const problem = error && (
        <p role="alert" className="font-medium text-error-600">
            {error}
        </p>
    );

    if (!source || !names || !rights) {
        return (
            <div className="w-full space-y-5">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a font here"
                    hint={ready ? 'TTF, OTF or WOFF' : 'TTF, OTF or WOFF. Download the engine above first'}
                    action="Choose a font"
                    inputId="font-file"
                    inputLabel="Choose a font file"
                    onFiles={([file]) => file && void open(file)}
                    disabled={!ready}
                    scene={<FontSubsetterScene />}
                />
                <DownloadRows ids={['font']} />
                {problem}
            </div>
        );
    }

    const face = output?.family ?? (specimen?.font === source.font ? specimen.family : undefined);

    return (
        <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="tool-stage min-w-0 space-y-6">
                <div className="space-y-2">
                    <h2 className="text-5xl break-words text-ink" style={{ fontFamily: face }}>
                        {[names.family, names.subfamily].filter(Boolean).join(' ') || 'Unnamed font'}
                    </h2>
                    <p className="text-3xl break-words text-ink" style={{ fontFamily: face }} aria-hidden="true">
                        Sphinx of black quartz, judge my vow 0123456789
                    </p>
                    <p className="break-all text-gray-600">
                        {source.file.name}, {total.toLocaleString('en-US')} characters, {size(source.file.size)}
                    </p>
                </div>

                {output && (
                    <section className="space-y-4 border-t border-dashed border-gray-300 pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p role="status" className="text-ink">
                                {size(source.file.size)} became <strong>{size(output.blob.size)}</strong>,{' '}
                                {output.characters.length.toLocaleString('en-US')} characters kept
                            </p>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => void downloadAll([output], output.name)}
                            >
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                Download {output.name}
                            </button>
                        </div>
                        <div
                            className="flex max-h-96 flex-wrap overflow-auto text-ink"
                            style={{ fontFamily: output.family }}
                            tabIndex={0}
                            role="region"
                            aria-label="Glyph preview"
                        >
                            {output.characters
                                .filter((code) => code > 32 && !/\p{C}|\p{Z}/u.test(String.fromCodePoint(code)))
                                .slice(0, PREVIEW_LIMIT)
                                .map((code) => (
                                    <span
                                        key={code}
                                        title={`U+${code.toString(16).toUpperCase().padStart(4, '0')}`}
                                        className="flex size-11 items-center justify-center text-2xl"
                                    >
                                        {String.fromCodePoint(code)}
                                    </span>
                                ))}
                        </div>
                        {output.characters.length > PREVIEW_LIMIT && (
                            <p className="text-gray-600">The preview shows the first {PREVIEW_LIMIT} characters.</p>
                        )}
                    </section>
                )}

                <section className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                    <h2 className="text-xl font-semibold text-ink">What the font says about itself</h2>
                    {rights.warnings.length > 0 && (
                        <ul className="space-y-1 text-error-600">
                            {rights.warnings.map((warning) => (
                                <li key={warning} className="flex gap-2">
                                    <Warning className="mt-1 size-4 shrink-0" weight="bold" aria-hidden="true" />
                                    {warning}
                                </li>
                            ))}
                        </ul>
                    )}
                    <dl className="divide-y divide-dashed divide-gray-300 break-words">
                        {[
                            ['Embedding (fsType)', rights.label],
                            ['Copyright', names.copyright],
                            ['Trademark', names.trademark],
                            ['Licence', names.licence],
                            ['Licence address', names.licenceUrl],
                        ].map(([term, value]) => (
                            <div key={term} className="py-2">
                                <dt className="text-gray-600">{term}</dt>
                                <dd className="max-h-40 overflow-auto whitespace-pre-line text-ink">
                                    {value ?? 'Not stated in the font'}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <p className="text-gray-600">
                        The font’s licence decides what you may do with it. Check it before you publish a changed copy.
                    </p>
                </section>

                <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                    <AddFiles dropzone={dropzone} label="Choose another font" disabled={!ready} inputId="font-file" />
                    <DriveLinkImport disabled={!ready} onFile={(file) => void open(file)} />
                </div>
            </div>

            <form
                className="min-w-0 space-y-6 tool-side-ruled"
                onSubmit={(event) => {
                    event.preventDefault();
                    void convert();
                }}
            >
                <label className="block space-y-1.5 font-semibold text-ink">
                    Characters to keep
                    <select
                        className="field h-12 w-full px-4 font-normal"
                        value={preset}
                        onChange={(event) => change(setPreset, event.target.value as Preset)}
                    >
                        {PRESETS.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                </label>
                {preset === 'custom' && (
                    <>
                        <label className="block space-y-1.5 font-semibold text-ink">
                            Text
                            <textarea
                                className="field h-24 w-full p-3 font-normal"
                                value={text}
                                onChange={(event) => change(setText, event.target.value)}
                            />
                        </label>
                        <label className="block space-y-1.5 font-semibold text-ink">
                            Unicode ranges
                            <input
                                className="field h-12 w-full px-4 font-mono font-normal"
                                placeholder="U+0030-0039, U+20AC"
                                value={ranges}
                                onChange={(event) => change(setRanges, event.target.value)}
                            />
                        </label>
                    </>
                )}
                <Choices
                    legend="Save as"
                    showLegend
                    name="font-format"
                    value={format}
                    onChange={(value) => change(setFormat, value)}
                    options={[
                        { value: 'woff2', label: 'WOFF2 (smallest, for the web)' },
                        { value: 'woff', label: 'WOFF' },
                        { value: 'sfnt', label: 'TTF or OTF (outlines unchanged)' },
                    ]}
                    className="[&>div]:flex-col"
                />
                <DownloadRows ids={['font']} />
                <div className="tool-action">
                    <button
                        type="submit"
                        className={output ? 'btn-secondary w-full' : 'btn-primary min-h-12 w-full'}
                        disabled={busy || !ready}
                    >
                        {busy ? 'Working…' : 'Create font'}
                    </button>
                </div>
                {problem}
            </form>
        </div>
    );
}
