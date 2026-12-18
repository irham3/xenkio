'use client';

import { motion, useReducedMotion } from 'motion/react';
import { Copy, PencilSimpleLine, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { BuiltinPanel } from '@/features/meeting-notes/components/builtin-panel';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { useLeaveGuard } from '@/lib/leave-guard';
import { ACTIONS, MAX_TEXT } from '../constants';
import { BUILTIN, useWritingAssist } from '../hooks/use-writing-assist';

const OPTION =
    'block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2';

export function WritingAssist() {
    const tool = useWritingAssist();
    const busy = tool.phase !== 'idle';
    const reduceMotion = useReducedMotion();
    const empty = tool.text.trim() === '';
    const builtinOffered = tool.builtin.availability !== 'unavailable' && tool.builtin.availability !== 'checking';

    useLeaveGuard(busy, tool.cancel);

    const copy = () =>
        navigator.clipboard.writeText(tool.result).then(
            () => toast.success('Copied'),
            () => toast.error('This browser did not allow copying. Select the text and copy it by hand.'),
        );

    return (
        <div className="w-full space-y-6">
            <section className="panel min-w-0 space-y-3 p-4 sm:p-6">
                <StepHeading step={1}>Your text</StepHeading>
                <label htmlFor="writing-text" className="sr-only">
                    Text to work on
                </label>
                <Textarea
                    id="writing-text"
                    rows={8}
                    maxLength={MAX_TEXT}
                    placeholder="Paste or type a message, an email or a paragraph, in English, Indonesian or another language"
                    value={tool.text}
                    disabled={busy}
                    onChange={(event) => tool.setText(event.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
                    <span>The text stays on this device.</span>
                    <span className="font-mono tabular-nums">
                        {tool.text.length} / {MAX_TEXT}
                    </span>
                </div>
            </section>

            <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                <StepHeading step={2}>Choose what to do</StepHeading>
                <fieldset className="space-y-1.5" disabled={busy}>
                    <legend className="text-sm font-medium text-ink">Change the tone, fix or shorten</legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {ACTIONS.map((action) => (
                            <label key={action.id} className={OPTION}>
                                <input
                                    type="radio"
                                    name="writing-action"
                                    className="sr-only"
                                    checked={tool.action === action.id}
                                    onChange={() => tool.setAction(action.id)}
                                />
                                <span className="block text-sm font-medium text-ink">{action.label}</span>
                                <span className="mt-0.5 block text-xs text-gray-600">{action.hint}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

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
                            <p className="text-sm text-gray-600">
                                Qwen3 is made by the Alibaba Qwen team and released under the Apache 2.0 licence. Don’t
                                use it to deceive people: where it matters, say a text was rewritten with AI.
                            </p>
                            <DownloadRows
                                ids={[tool.option.downloadId]}
                                compact
                                className="border-t border-dashed border-gray-200 pt-4"
                            />
                        </>
                    )
                )}

                {busy && (
                    <div
                        className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4"
                        role="status"
                        aria-live="polite"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <p className="min-w-0 flex-1 text-sm text-ink">
                                {tool.phase === 'loading' ? 'Loading the model' : 'Writing'}
                            </p>
                            <Button size="sm" variant="outline" className="h-11" onClick={tool.cancel}>
                                Stop
                            </Button>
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
                {tool.error && (
                    <p role="alert" className="text-sm text-red-700">
                        {tool.error}
                    </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                    <Button className="h-12 px-8" disabled={empty || busy || !tool.ready} onClick={tool.run}>
                        <Sparkle className="mr-2 size-4" weight="bold" aria-hidden />
                        Write it
                    </Button>
                    {!tool.ready ? (
                        <p className="text-sm text-gray-600">
                            {tool.model === BUILTIN
                                ? 'Let Chrome download its model above first.'
                                : 'Download the model above first. It is saved for offline use.'}
                        </p>
                    ) : (
                        empty && <p className="text-sm text-gray-600">Add some text first.</p>
                    )}
                </div>
            </section>

            {(tool.result || tool.phase === 'writing') && (
                <motion.section
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
                    className="panel min-w-0 space-y-4 p-4 sm:p-6"
                >
                    <StepHeading step={3}>Result</StepHeading>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="space-y-1.5">
                            <h3 className="text-sm font-medium text-gray-600">Before</h3>
                            <p className="rounded-lg border border-gray-200 p-4 text-sm whitespace-pre-wrap text-gray-600">
                                {tool.source}
                            </p>
                        </div>
                        <div className="space-y-1.5">
                            <h3 className="text-sm font-medium text-ink">After</h3>
                            <p
                                className="min-h-24 rounded-lg border border-primary/40 bg-surface p-4 text-sm whitespace-pre-wrap text-ink"
                                aria-live="polite"
                                aria-busy={tool.phase === 'writing'}
                            >
                                {tool.result}
                            </p>
                        </div>
                    </div>
                    <p className="text-sm text-gray-600">
                        Read it before you send it: language models can change a fact or a name, more so the smaller
                        ones.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Button className="h-11" onClick={() => void copy()} disabled={busy || !tool.result}>
                            <Copy className="mr-2 size-4" weight="bold" aria-hidden />
                            Copy
                        </Button>
                        <Button
                            variant="outline"
                            className="h-11"
                            onClick={tool.takeResult}
                            disabled={busy || !tool.result}
                        >
                            <PencilSimpleLine className="mr-2 size-4" weight="bold" aria-hidden />
                            Work on this text
                        </Button>
                    </div>
                </motion.section>
            )}
        </div>
    );
}
