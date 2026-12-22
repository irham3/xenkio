'use client';

import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Blank, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { formatDecimal, pairedSide, sanitizeDimension, simplifyRatio, toNumber } from '../lib/aspect-ratio-utils';
import { Frame } from './frame';

type ActiveTarget = 'width' | 'height';

const PRESETS = [
    { label: '16:9', name: 'Widescreen', width: 1920, height: 1080 },
    { label: '9:16', name: 'Vertical', width: 1080, height: 1920 },
    { label: '1:1', name: 'Square', width: 1080, height: 1080 },
    { label: '4:3', name: 'Classic', width: 1600, height: 1200 },
    { label: '3:2', name: 'Photo', width: 1800, height: 1200 },
    { label: '5:4', name: 'Print', width: 1500, height: 1200 },
    { label: '21:9', name: 'Ultrawide', width: 2560, height: 1080 },
    { label: '2:3', name: 'Portrait', width: 1200, height: 1800 },
];

function formatCompact(value: number): string {
    return value.toLocaleString('en-US', { maximumFractionDigits: 4 });
}

export function AspectRatioCalculator() {
    const [sourceWidth, setSourceWidth] = useState('1920');
    const [sourceHeight, setSourceHeight] = useState('1080');
    const [targetWidth, setTargetWidth] = useState('1280');
    const [targetHeight, setTargetHeight] = useState('720');
    const [activeTarget, setActiveTarget] = useState<ActiveTarget>('width');

    const source = useMemo(() => {
        const width = toNumber(sourceWidth);
        const height = toNumber(sourceHeight);
        const isValid = width > 0 && height > 0;
        const [ratioWidth, ratioHeight] = isValid ? simplifyRatio(width, height) : [0, 0];
        const decimal = isValid ? width / height : 0;
        const orientation = !isValid
            ? 'Unknown'
            : width === height
              ? 'Square'
              : width > height
                ? 'Landscape'
                : 'Portrait';

        return {
            width,
            height,
            isValid,
            ratioWidth,
            ratioHeight,
            decimal,
            orientation,
        };
    }, [sourceWidth, sourceHeight]);

    const ratioLabel = `${source.ratioWidth}:${source.ratioHeight}`;
    const sourceLabel = source.isValid
        ? `${formatCompact(source.width)} x ${formatCompact(source.height)}`
        : 'Invalid dimensions';
    const cssAspectRatio = source.isValid ? `${source.ratioWidth} / ${source.ratioHeight}` : 'Not set';
    const paddingFallback = source.isValid ? `${formatDecimal((source.height / source.width) * 100, 3)}%` : 'Not set';

    const target = useMemo(() => {
        const typed = toNumber(activeTarget === 'width' ? targetWidth : targetHeight);
        const isValid = source.isValid && typed > 0;
        const paired = !isValid
            ? null
            : activeTarget === 'width'
              ? pairedSide(typed, source.width, source.height)
              : pairedSide(typed, source.height, source.width);
        const width = activeTarget === 'width' ? typed : (paired?.value ?? 0);
        const height = activeTarget === 'height' ? typed : (paired?.value ?? 0);
        const scale = isValid ? (width / source.width) * 100 : 0;
        const rounded = paired !== null && Math.abs(paired.value - paired.exact) > 1e-3;

        return {
            width,
            height,
            isValid,
            scale,
            widthInput: activeTarget === 'width' ? targetWidth : paired ? String(paired.value) : '',
            heightInput: activeTarget === 'height' ? targetHeight : paired ? String(paired.value) : '',
            roundingNote: rounded
                ? `Exact ${activeTarget === 'width' ? 'height' : 'width'} ${formatDecimal(paired.exact)}, rounded to whole pixels`
                : null,
            label: isValid ? `${formatCompact(width)} x ${formatCompact(height)}` : 'Set a target',
        };
    }, [activeTarget, source.height, source.isValid, source.width, targetHeight, targetWidth]);

    // Compared on a log scale so portrait and landscape ratios are judged alike.
    const closestPreset = useMemo(() => {
        if (!source.isValid) return null;
        const distance = (preset: (typeof PRESETS)[number]) =>
            Math.abs(Math.log(preset.width / preset.height / source.decimal));
        const preset = PRESETS.reduce((best, next) => (distance(next) < distance(best) ? next : best));

        return { label: preset.label, isExact: distance(preset) < 1e-9 };
    }, [source.decimal, source.isValid]);

    return (
        <Worksheet
            aside={
                source.isValid ? (
                    <Receipt
                        label="The ratio is"
                        value={ratioLabel}
                        rows={[
                            { label: 'As a decimal', value: formatDecimal(source.decimal) },
                            { label: 'Shape', value: source.orientation },
                            ...(closestPreset
                                ? [
                                      {
                                          label: closestPreset.isExact ? 'Matches' : 'Closest to',
                                          value: closestPreset.label,
                                      },
                                  ]
                                : []),
                            { label: 'aspect-ratio', value: cssAspectRatio },
                            { label: 'padding-bottom', value: paddingFallback },
                            { label: 'Width', value: `height × ${formatDecimal(source.decimal)}` },
                            { label: 'Height', value: `width / ${formatDecimal(source.decimal)}` },
                            ...(target.isValid
                                ? [
                                      { label: 'New size', value: target.label },
                                      { label: 'Scale', value: `${formatDecimal(target.scale, 2)}% of the width` },
                                  ]
                                : []),
                        ]}
                    >
                        <div className="flex flex-wrap gap-x-3">
                            <CopyButton value={`aspect-ratio: ${cssAspectRatio};`} label="Copy CSS" variant="ghost" />
                            <CopyButton
                                value={`padding-bottom: ${paddingFallback};`}
                                label="Copy fallback"
                                variant="ghost"
                            />
                            <CopyButton value={sourceLabel} label="Copy source" variant="ghost" />
                            {target.isValid && (
                                <>
                                    <CopyButton value={target.label} label="Copy new size" variant="ghost" />
                                    <CopyButton
                                        value={`${target.width}w ${target.height}h`}
                                        label="Copy shorthand"
                                        variant="ghost"
                                    />
                                </>
                            )}
                        </div>
                    </Receipt>
                ) : (
                    <Receipt label="The ratio is" value="?">
                        <p>Enter a width and a height above zero</p>
                    </Receipt>
                )
            }
        >
            <Sentence>
                My picture is{' '}
                <Blank
                    aria-label="Source width in pixels"
                    value={sourceWidth}
                    onChange={(value) => setSourceWidth(sanitizeDimension(value))}
                />{' '}
                by{' '}
                <Blank
                    aria-label="Source height in pixels"
                    value={sourceHeight}
                    onChange={(value) => setSourceHeight(sanitizeDimension(value))}
                />
                . Make it{' '}
                <span className="whitespace-nowrap">
                    <Blank
                        aria-label="Target width"
                        value={target.widthInput}
                        onChange={(value) => {
                            setActiveTarget('width');
                            setTargetWidth(sanitizeDimension(value));
                        }}
                    />{' '}
                    wide
                </span>{' '}
                and it is{' '}
                <span className="whitespace-nowrap">
                    <Blank
                        aria-label="Target height"
                        value={target.heightInput}
                        onChange={(value) => {
                            setActiveTarget('height');
                            setTargetHeight(sanitizeDimension(value));
                        }}
                    />{' '}
                    tall
                </span>
            </Sentence>
            {target.roundingNote && <p className="text-gray-600">{target.roundingNote}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-5">
                <button
                    type="button"
                    className="link-action"
                    onClick={() => {
                        setSourceWidth(sourceHeight);
                        setSourceHeight(sourceWidth);
                    }}
                >
                    Swap width and height
                </button>
                {PRESETS.map((preset) => (
                    <button
                        key={preset.label}
                        type="button"
                        className="link-action"
                        title={`${preset.width} x ${preset.height}`}
                        onClick={() => {
                            setSourceWidth(String(preset.width));
                            setSourceHeight(String(preset.height));
                        }}
                    >
                        {preset.label} {preset.name.toLowerCase()}
                    </button>
                ))}
            </div>
            {source.isValid && (
                <Frame
                    width={source.width}
                    height={source.height}
                    target={target.isValid ? { width: target.width, height: target.height } : null}
                    ratio={ratioLabel}
                />
            )}
        </Worksheet>
    );
}
