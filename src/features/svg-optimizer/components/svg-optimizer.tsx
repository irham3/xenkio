'use client';

import { Switch } from '@/components/ui/switch';
import { useId, useMemo, useState, useRef } from 'react';
import Image from 'next/image';
import { useSvgOptimizer } from '../hooks/use-svg-optimizer';
import { SAMPLE_SVG } from '../constants';
import { formatBytes, formatSizeChange, toPreviewUrl } from '../lib/svg-optimizer-utils';
import { toast } from 'sonner';
import { Choices, ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { CompareView } from '@/components/tools/compare-view';
import { CopyAction } from '@/features/box-shadow/components/css-sheet';
import { useImageSize } from '@/hooks';

type PreviewTab = 'code' | 'preview';

function SvgImage({ src, label }: { src: string | null; label: string }) {
    const [failed, setFailed] = useState(false);
    return !src || failed ? (
        <p className="text-center text-gray-600">This SVG cannot be previewed</p>
    ) : (
        <Image
            src={src}
            alt={label}
            width={192}
            height={192}
            unoptimized
            className="w-full h-48 object-contain"
            onError={() => setFailed(true)}
        />
    );
}

export function SvgOptimizer() {
    const {
        svg,
        multipass,
        plugins,
        result,
        isProcessing,
        optimize,
        updateSvg,
        togglePlugin,
        setAllPlugins,
        toggleMultipass,
    } = useSvgOptimizer();

    const [showPlugins, setShowPlugins] = useState(false);
    const [previewTab, setPreviewTab] = useState<PreviewTab>('code');
    const [fileName, setFileName] = useState('optimized');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const choiceName = useId();

    const success = result && 'output' in result ? result : null;
    const failure = result && 'error' in result ? result.error : null;

    const handleDownload = () => {
        if (!success) return;
        const url = URL.createObjectURL(new Blob([success.output], { type: 'image/svg+xml' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.min.svg`;
        a.click();
        // Revoking in the same tick cancels the download in some browsers.
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const loadFile = async (file: File) => {
        try {
            updateSvg(await file.text());
            setFileName(file.name.replace(/\.svg$/i, '') || 'optimized');
        } catch {
            toast.error('Could not read the file');
        }
    };

    const enabledCount = plugins.filter((p) => p.enabled).length;
    const originalPreviewUrl = useMemo(() => (svg ? toPreviewUrl(svg) : null), [svg]);
    const output = success?.output;
    const outputPreviewUrl = useMemo(() => (output ? toPreviewUrl(output) : null), [output]);
    const originalSize = useImageSize(originalPreviewUrl);
    const outputSize = useImageSize(outputPreviewUrl);

    return (
        <Spread
            toolbar={
                <>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <Switch aria-label="Multipass" checked={multipass} onCheckedChange={toggleMultipass} />
                        Multipass: optimize more than once
                    </label>
                    <button
                        type="button"
                        data-idle=""
                        aria-expanded={showPlugins}
                        onClick={() => setShowPlugins((v) => !v)}
                        className="link-action"
                    >
                        Plugins ({enabledCount}/{plugins.length} enabled)
                    </button>
                    {showPlugins && (
                        <div className="w-full pb-2">
                            <div className="flex flex-wrap gap-x-4">
                                <button type="button" onClick={() => setAllPlugins(true)} className="link-action">
                                    Enable all
                                </button>
                                <button type="button" onClick={() => setAllPlugins(false)} className="link-action">
                                    Disable all
                                </button>
                            </div>
                            <div className="grid max-h-56 gap-x-4 overflow-y-auto sm:grid-cols-2 min-[54rem]:grid-cols-3">
                                {plugins.map((plugin) => (
                                    <label
                                        key={plugin.name}
                                        title={plugin.description}
                                        className="flex min-h-11 cursor-pointer items-center gap-2 text-ink"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={plugin.enabled}
                                            onChange={() => togglePlugin(plugin.name)}
                                            className="size-4 shrink-0 cursor-pointer accent-ink"
                                        />
                                        {plugin.label}
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            }
        >
            <Leaf
                title="SVG input"
                htmlFor="svg-input"
                actions={
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                updateSvg(SAMPLE_SVG);
                                setFileName('sample');
                            }}
                            className="link-action"
                        >
                            Use the sample
                        </button>
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="link-action">
                            Upload SVG file
                        </button>
                        <button
                            type="button"
                            onClick={optimize}
                            disabled={isProcessing || !svg.trim()}
                            className="btn-primary"
                        >
                            {isProcessing ? 'Optimizing...' : 'Optimize SVG'}
                        </button>
                    </>
                }
                foot={<p>{svg.length.toLocaleString()} chars</p>}
            >
                <textarea
                    id="svg-input"
                    value={svg}
                    onChange={(e) => updateSvg(e.target.value)}
                    onDragOver={(e) => {
                        if (e.dataTransfer.types.includes('Files')) e.preventDefault();
                    }}
                    onDrop={(e) => {
                        const file = e.dataTransfer.files[0];
                        if (!file) return;
                        e.preventDefault();
                        void loadFile(file);
                    }}
                    placeholder="Paste SVG code or drop a file here"
                    spellCheck={false}
                    className="ruled break-all"
                />
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".svg,image/svg+xml"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void loadFile(file);
                        e.target.value = '';
                    }}
                    className="hidden"
                />
            </Leaf>

            <Leaf
                title="Result"
                actions={
                    success && (
                        <>
                            <button type="button" onClick={handleDownload} className="link-action">
                                Download SVG
                            </button>
                            <CopyAction text={success.output} what="SVG" />
                        </>
                    )
                }
                foot={
                    success && (
                        <p className="tabular-nums">
                            Original {formatBytes(success.originalSize)}, optimized {formatBytes(success.resultSize)} (
                            {formatSizeChange(success.originalSize, success.resultSize)}) in{' '}
                            {success.executionTime.toFixed(1)} ms
                        </p>
                    )
                }
            >
                <Choices
                    legend="Show"
                    name={choiceName}
                    value={previewTab}
                    options={[
                        { value: 'code', label: 'Code' },
                        { value: 'preview', label: 'Picture' },
                    ]}
                    onChange={setPreviewTab}
                />

                {failure && <ErrorSlip>Optimization failed. {failure}</ErrorSlip>}

                {previewTab === 'code' ? (
                    <pre aria-live="polite" className="ruled break-all whitespace-pre-wrap">
                        {success?.output ?? (
                            <span className="text-gray-600">
                                {isProcessing ? 'Optimizing...' : 'Paste SVG, then choose Optimize SVG'}
                            </span>
                        )}
                    </pre>
                ) : success && originalPreviewUrl && outputPreviewUrl && originalSize && outputSize ? (
                    <CompareView
                        before={originalPreviewUrl}
                        after={outputPreviewUrl}
                        width={originalSize.width}
                        height={originalSize.height}
                        zoom="fit"
                        beforeAlt="Original SVG preview"
                        afterAlt="Optimized SVG preview"
                        checkerboard
                    />
                ) : success ? (
                    <div className="grid grid-cols-2 gap-4">
                        <figure className="space-y-2">
                            <figcaption className="text-gray-600">Before</figcaption>
                            <SvgImage key={originalPreviewUrl} src={originalPreviewUrl} label="Original SVG preview" />
                        </figure>
                        <figure className="space-y-2">
                            <figcaption className="text-gray-600">After</figcaption>
                            <SvgImage key={outputPreviewUrl} src={outputPreviewUrl} label="Optimized SVG preview" />
                        </figure>
                    </div>
                ) : svg ? (
                    <SvgImage key={originalPreviewUrl} src={originalPreviewUrl} label="SVG preview" />
                ) : (
                    <p className="text-gray-600">No SVG to preview</p>
                )}
            </Leaf>
        </Spread>
    );
}
