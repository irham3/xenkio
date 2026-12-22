'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { FontSubsetterScene } from './font-subsetter-scene';
import { useEffect, useState } from 'react';
import { DownloadSimple, Warning } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { DriveLinkImport } from '@/components/shared';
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

    return (
        <div className="w-full space-y-5">
            {!source ? (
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
            ) : (
                <div className="space-y-2">
                    <p className="text-sm break-all text-gray-700">{source.file.name}</p>
                    <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                        <AddFiles
                            dropzone={dropzone}
                            label="Choose another font"
                            disabled={!ready}
                            inputId="font-file"
                        />
                        <DriveLinkImport disabled={!ready} onFile={(file) => void open(file)} />
                    </div>
                </div>
            )}
            <div className="panel p-4 sm:p-5">
                <DownloadRows ids={['font']} />
            </div>

            {error && (
                <p role="alert" className="panel p-4 text-sm font-medium text-error-600">
                    {error}
                </p>
            )}

            {source && names && rights && (
                <div className="grid items-start gap-5 lg:grid-cols-2">
                    <div className="panel space-y-3 p-5">
                        <h2 className="text-lg font-semibold text-ink">
                            {[names.family, names.subfamily].filter(Boolean).join(' ') || 'Unnamed font'}
                        </h2>
                        <p className="text-sm text-gray-600">
                            {total.toLocaleString('en-US')} characters · {size(source.file.size)}
                        </p>
                        {rights.warnings.length > 0 && (
                            <ul className="border-error-600 text-error-600 space-y-1 rounded-lg border p-3 text-sm">
                                {rights.warnings.map((warning) => (
                                    <li key={warning} className="flex gap-2">
                                        <Warning className="mt-0.5 size-4 shrink-0" weight="bold" aria-hidden="true" />
                                        {warning}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <dl className="space-y-2 text-sm break-words">
                            {[
                                ['Embedding (fsType)', rights.label],
                                ['Copyright', names.copyright],
                                ['Trademark', names.trademark],
                                ['Licence', names.licence],
                                ['Licence address', names.licenceUrl],
                            ].map(([term, value]) => (
                                <div key={term}>
                                    <dt className="text-gray-600">{term}</dt>
                                    <dd className="max-h-40 overflow-auto whitespace-pre-line text-ink">
                                        {value ?? 'Not stated in the font'}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        <p className="text-xs text-gray-600">
                            The font’s licence decides what you may do with it. Check it before you publish a changed
                            copy.
                        </p>
                    </div>

                    <form
                        className="panel space-y-4 p-5"
                        onSubmit={(event) => {
                            event.preventDefault();
                            void convert();
                        }}
                    >
                        <label className="block space-y-1.5 text-sm font-semibold text-ink">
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
                                <label className="block space-y-1.5 text-sm font-semibold text-ink">
                                    Text
                                    <textarea
                                        className="field h-24 w-full p-3 font-normal"
                                        value={text}
                                        onChange={(event) => change(setText, event.target.value)}
                                    />
                                </label>
                                <label className="block space-y-1.5 text-sm font-semibold text-ink">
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
                        <label className="block space-y-1.5 text-sm font-semibold text-ink">
                            Save as
                            <select
                                className="field h-12 w-full px-4 font-normal"
                                value={format}
                                onChange={(event) => change(setFormat, event.target.value as Format)}
                            >
                                <option value="woff2">WOFF2 (smallest, for the web)</option>
                                <option value="woff">WOFF</option>
                                <option value="sfnt">TTF or OTF (outlines unchanged)</option>
                            </select>
                        </label>
                        <button type="submit" className="btn-primary" disabled={busy || !ready}>
                            {busy ? 'Working…' : 'Create font'}
                        </button>
                    </form>
                </div>
            )}

            {source && output && (
                <div className="panel space-y-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p role="status" className="text-sm text-ink">
                            {size(source.file.size)} → <strong>{size(output.blob.size)}</strong> ·{' '}
                            {output.characters.length.toLocaleString('en-US')} characters
                        </p>
                        <button
                            type="button"
                            className="btn-primary text-sm"
                            onClick={() => void downloadAll([output], output.name)}
                        >
                            <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                            Download {output.name}
                        </button>
                    </div>
                    <div
                        className="flex max-h-96 flex-wrap gap-1 overflow-auto"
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
                                    className="flex size-11 items-center justify-center rounded-md border border-gray-200 text-2xl text-ink"
                                >
                                    {String.fromCodePoint(code)}
                                </span>
                            ))}
                    </div>
                    {output.characters.length > PREVIEW_LIMIT && (
                        <p className="text-xs text-gray-600">The preview shows the first {PREVIEW_LIMIT} characters.</p>
                    )}
                </div>
            )}
        </div>
    );
}
