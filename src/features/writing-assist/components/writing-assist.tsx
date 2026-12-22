'use client';

import { Copy, PencilSimpleLine } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { Choices, ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { Progress } from '@/components/ui/progress';
import { BuiltinPanel } from '@/features/meeting-notes/components/builtin-panel';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { useLeaveGuard } from '@/lib/leave-guard';
import { ACTIONS, MAX_TEXT } from '../constants';
import { BUILTIN, useWritingAssist } from '../hooks/use-writing-assist';

export function WritingAssist() {
    const tool = useWritingAssist();
    const busy = tool.phase !== 'idle';
    const empty = tool.text.trim() === '';
    const builtinOffered = tool.builtin.availability !== 'unavailable' && tool.builtin.availability !== 'checking';

    useLeaveGuard(busy, tool.cancel);

    const copy = () =>
        navigator.clipboard.writeText(tool.result).then(
            () => toast.success('Copied'),
            () => toast.error('This browser did not allow copying. Select the text and copy it by hand.'),
        );

    const action = ACTIONS.find((entry) => entry.id === tool.action);

    return (
        <Spread
            toolbar={
                <div className="w-full py-1">
                    <Choices
                        legend="Change the tone, fix or shorten"
                        name="writing-action"
                        value={tool.action}
                        options={ACTIONS.map((entry) => ({ value: entry.id, label: entry.label, disabled: busy }))}
                        onChange={tool.setAction}
                    />
                    <p className="text-gray-600">{action?.hint}</p>
                </div>
            }
        >
            <Leaf
                title="Your text"
                htmlFor="writing-text"
                foot={`${tool.text.length} / ${MAX_TEXT} characters. The text stays on this device`}
            >
                <textarea
                    id="writing-text"
                    maxLength={MAX_TEXT}
                    placeholder="Paste or type a message, an email or a paragraph, in English, Indonesian or another language"
                    value={tool.text}
                    disabled={busy}
                    onChange={(event) => tool.setText(event.target.value)}
                    className="ruled font-sans! text-lg!"
                />
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        className="btn-primary"
                        disabled={empty || busy || !tool.ready}
                        onClick={tool.run}
                    >
                        Write it
                    </button>
                    {!tool.ready ? (
                        <p className="text-gray-600">
                            {tool.model === BUILTIN
                                ? 'Let Chrome download its model below first'
                                : 'Download the model below first. It is saved for offline use'}
                        </p>
                    ) : (
                        empty && <p className="text-gray-600">Add some text first</p>
                    )}
                </div>
                {tool.model && (
                    <ModelPicker
                        legend="Model"
                        hint="A language model that runs in this browser. Bigger ones write better and need more memory. The same downloads serve AI Meeting Notes."
                        name="writing-model"
                        options={tool.models}
                        value={tool.model}
                        onChange={tool.choose}
                        disabled={busy}
                        extras={
                            builtinOffered
                                ? [
                                      {
                                          value: BUILTIN,
                                          label: 'Chrome built-in AI',
                                          detail: 'Gemini Nano, kept by Chrome. Best with English.',
                                      },
                                  ]
                                : undefined
                        }
                    />
                )}
                {tool.model === BUILTIN ? (
                    <BuiltinPanel builtin={tool.builtin} disabled={busy} />
                ) : (
                    tool.option && (
                        <>
                            <DownloadRows ids={[tool.option.downloadId]} compact />
                            <p className="text-[0.9375rem] text-gray-600">
                                Qwen3 is made by the Alibaba Qwen team and released under the Apache 2.0 licence. Don’t
                                use it to deceive people: where it matters, say a text was rewritten with AI.
                            </p>
                        </>
                    )
                )}
            </Leaf>
            <Leaf
                title="Rewritten"
                actions={
                    tool.result && (
                        <>
                            <button
                                type="button"
                                className="btn-secondary px-4"
                                onClick={tool.takeResult}
                                disabled={busy}
                            >
                                <PencilSimpleLine className="size-4" weight="bold" aria-hidden />
                                Work on this text
                            </button>
                            <button
                                type="button"
                                className="btn-primary px-4"
                                onClick={() => void copy()}
                                disabled={busy}
                            >
                                <Copy className="size-4" weight="bold" aria-hidden />
                                Copy
                            </button>
                        </>
                    )
                }
            >
                {busy && (
                    <div className="space-y-2" role="status" aria-live="polite">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-ink">{tool.phase === 'loading' ? 'Loading the model' : 'Writing'}</p>
                            <button type="button" className="btn-secondary" onClick={tool.cancel}>
                                Stop
                            </button>
                        </div>
                        {tool.phase === 'loading' && tool.model !== BUILTIN && (
                            <Progress
                                value={tool.loadPercent}
                                className="h-2"
                                aria-label="Loading the model"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={tool.loadPercent}
                            />
                        )}
                    </div>
                )}
                {tool.error && <ErrorSlip>{tool.error}</ErrorSlip>}
                {tool.result || tool.phase === 'writing' ? (
                    <>
                        <p
                            className="min-h-24 text-lg whitespace-pre-wrap text-ink"
                            aria-live="polite"
                            aria-busy={tool.phase === 'writing'}
                        >
                            {tool.result}
                        </p>
                        <p className="text-gray-600">
                            Read it before you send it: language models can change a fact or a name, more so the smaller
                            ones
                        </p>
                        <h3 className="mt-4 font-semibold text-ink">Before</h3>
                        <p className="whitespace-pre-wrap text-gray-600">{tool.source}</p>
                    </>
                ) : (
                    !busy && !tool.error && <p className="text-gray-600">The new version appears here, beside yours</p>
                )}
            </Leaf>
        </Spread>
    );
}
