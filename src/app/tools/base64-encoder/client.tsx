'use client';

import { useBase64 } from '@/features/base64-encoder/hooks/use-base64';
import { ArrowsLeftRight, DownloadSimple, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { CopyButton, DriveLinkImport } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';

const MODES = [
    { value: 'encode', label: 'Encode' },
    { value: 'decode', label: 'Decode' },
] as const;

const EXAMPLES = {
    encode: { from: 'Meet me at noon', to: 'TWVldCBtZSBhdCBub29u' },
    decode: { from: 'TWVldCBtZSBhdCBub29u', to: 'Meet me at noon' },
} as const;

function save(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
}

export default function Base64EncoderClient() {
    const { options, result, isEncoding, updateOption, encodeFile, swapInputOutput } = useBase64();
    const encoding = options.mode === 'encode';
    const example = EXAMPLES[options.mode];
    const fullOutput = result?.fullOutput;
    const file = result?.file;

    const copyAll = async (blob: Blob) => {
        try {
            await navigator.clipboard.writeText(await blob.text());
            toast.success('Copied the full result');
        } catch {
            toast.error('Could not copy this much text. Download it instead.');
        }
    };

    const saveDecoded = ({ bytes, mimeType }: NonNullable<typeof file>) => {
        const subtype = mimeType.split('/')[1]?.split('+')[0];
        const extension = subtype && subtype !== 'octet-stream' ? subtype : 'bin';
        save(new Blob([bytes], { type: mimeType }), `decoded.${extension}`);
    };

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="What to do"
                        name="base64-mode"
                        value={options.mode}
                        options={MODES}
                        onChange={(mode) => updateOption('mode', mode)}
                    />
                    {encoding && (
                        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={options.urlSafe}
                                onChange={(event) => updateOption('urlSafe', event.target.checked)}
                                className="size-[1.125rem] accent-primary"
                            />
                            Safe for URLs, no padding
                        </label>
                    )}
                </>
            }
        >
            <Leaf
                title={encoding ? 'Text to encode' : 'Base64 to decode'}
                htmlFor="input-text"
                actions={
                    result?.output && !result.error && !fullOutput ? (
                        <button type="button" onClick={swapInputOutput} className="link-action">
                            <ArrowsLeftRight aria-hidden="true" weight="bold" className="size-4" />
                            Swap sides
                        </button>
                    ) : null
                }
                foot={`${options.input.length.toLocaleString()} characters`}
            >
                <textarea
                    id="input-text"
                    value={options.input}
                    onChange={(event) => updateOption('input', event.target.value)}
                    placeholder={encoding ? 'Type or paste text' : 'Paste a Base64 string'}
                    spellCheck={false}
                    className="ruled break-all"
                />
                {encoding && (
                    <div className="flex flex-wrap gap-x-5">
                        <label className="link-action cursor-pointer focus-within:outline-2 focus-within:outline-primary">
                            <UploadSimple aria-hidden="true" weight="bold" className="size-4" />
                            {isEncoding ? 'Encoding the file' : 'Encode a file'}
                            <input
                                type="file"
                                disabled={isEncoding}
                                className="sr-only"
                                onChange={(event) => {
                                    const chosen = event.target.files?.[0];
                                    event.target.value = '';
                                    if (chosen) void encodeFile(chosen);
                                }}
                            />
                        </label>
                        <DriveLinkImport onFile={(chosen) => void encodeFile(chosen)} disabled={isEncoding} />
                    </div>
                )}
            </Leaf>

            <Leaf
                title={encoding ? 'Base64' : 'Decoded text'}
                actions={
                    result &&
                    !result.error && (
                        <>
                            {fullOutput && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => void copyAll(fullOutput)}
                                        className="btn-secondary"
                                    >
                                        Copy all
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => save(fullOutput, 'encoded.txt')}
                                        className="btn-primary"
                                    >
                                        <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                                        Download .txt
                                    </button>
                                </>
                            )}
                            {file && (
                                <button type="button" onClick={() => saveDecoded(file)} className="btn-primary">
                                    <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                                    Download file
                                </button>
                            )}
                            {result.output && !fullOutput && <CopyButton value={result.output} variant="default" />}
                        </>
                    )
                }
                foot={
                    fullOutput
                        ? `Showing the first ${result.output.length.toLocaleString()} of ${result.outputLength.toLocaleString()} characters. Copy all or download the file for the rest.`
                        : result?.output && !result.error
                          ? `${result.inputLength.toLocaleString()} characters became ${result.outputLength.toLocaleString()}`
                          : null
                }
            >
                {result?.error ? (
                    <ErrorSlip>{result.error}</ErrorSlip>
                ) : result?.output ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-all whitespace-pre-wrap">
                        {result.output}
                    </pre>
                ) : (
                    <Example from={example.from} to={example.to} onTry={() => updateOption('input', example.from)} />
                )}
            </Leaf>
        </Spread>
    );
}
