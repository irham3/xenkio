'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowsLeftRight, Copy, Microphone, SpeakerHigh, Stop, Trash } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { LANGUAGES, type Language } from '@/features/translator/models';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { useInterpreter, type Phase } from '../hooks/use-interpreter';
import { conversationText, isLanguage, MAX_TURN_SECONDS, translationModel, type Side } from '../lib/interpreter';

const LANGUAGE_CODES = Object.keys(LANGUAGES).filter(isLanguage);

const STATUS: Record<Exclude<Phase, 'idle' | 'recording'>, string> = {
    loading: 'Loading the speech model',
    listening: 'Writing down what was said',
    translating: 'Translating. The first turn in each direction also loads its model',
};

function LanguageSelect({
    id,
    label,
    value,
    onChange,
    disabled,
}: {
    id: string;
    label: string;
    value: Language;
    onChange: (language: Language) => void;
    disabled: boolean;
}) {
    return (
        <div className="min-w-0 flex-1 space-y-1.5">
            <label htmlFor={id} className="block text-sm font-medium text-ink">
                {label}
            </label>
            <select
                id={id}
                className="field h-11 w-full text-sm"
                value={value}
                disabled={disabled}
                onChange={(event) => {
                    if (isLanguage(event.target.value)) onChange(event.target.value);
                }}
            >
                {LANGUAGE_CODES.map((code) => (
                    <option key={code} value={code}>
                        {LANGUAGES[code]}
                    </option>
                ))}
            </select>
        </div>
    );
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function Interpreter() {
    const tool = useInterpreter();
    const reduceMotion = useReducedMotion();
    const busy = tool.phase !== 'idle';
    const { a, b } = tool.languages;
    const there = translationModel(a, b);
    const back = translationModel(b, a);
    const uniqueModels = there.downloadId === back.downloadId ? [there] : [there, back];

    useLeaveGuard(busy, tool.cancel);

    const copy = () =>
        navigator.clipboard.writeText(conversationText(tool.turns)).then(
            () => toast.success('Copied'),
            () => toast.error('This browser did not allow copying.'),
        );

    const speakButton = (side: Side) => {
        const language = LANGUAGES[tool.languages[side]];
        const recording = tool.phase === 'recording' && tool.speaker === side;
        return (
            <Button
                key={side}
                className={cn('h-16 min-w-0 flex-1 text-base', recording && 'bg-red-700 hover:bg-red-800')}
                variant={recording || side === 'a' ? 'default' : 'outline'}
                disabled={!tool.ready || (busy && !recording)}
                onClick={() => (recording ? tool.stop() : tool.start(side))}
                aria-label={recording ? `Stop and translate from ${language}` : `Speak ${language}`}
            >
                {recording ? (
                    <>
                        <Stop className="mr-2 size-5" weight="fill" aria-hidden />
                        Stop <span className="ml-2 font-mono text-sm tabular-nums">{clock(tool.seconds)}</span>
                    </>
                ) : (
                    <>
                        <Microphone className="mr-2 size-5" weight="bold" aria-hidden />
                        Speak {language}
                    </>
                )}
            </Button>
        );
    };

    return (
        <div className="w-full space-y-6">
            <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                <StepHeading step={1}>Languages and models</StepHeading>
                <div className="flex items-end gap-2">
                    <LanguageSelect
                        id="interpreter-a"
                        label="You speak"
                        value={a}
                        onChange={(language) => tool.setLanguage('a', language)}
                        disabled={busy}
                    />
                    <Button
                        variant="outline"
                        size="icon"
                        className="size-11 shrink-0"
                        onClick={tool.swap}
                        disabled={busy}
                        aria-label="Swap the two languages"
                    >
                        <ArrowsLeftRight className="size-4" weight="bold" aria-hidden />
                    </Button>
                    <LanguageSelect
                        id="interpreter-b"
                        label="They speak"
                        value={b}
                        onChange={(language) => tool.setLanguage('b', language)}
                        disabled={busy}
                    />
                </div>
                {tool.speechOptions.length > 0 && (
                    <ModelPicker
                        legend="Speech recognition"
                        hint="Whisper writes down what is said. The same downloads serve Speech to Text and AI Meeting Notes."
                        name="interpreter-speech"
                        options={tool.speechOptions}
                        value={tool.speechId}
                        onChange={tool.chooseSpeech}
                        disabled={busy}
                    />
                )}
                <div className="space-y-1 text-sm text-gray-600">
                    <p>
                        Speech recognition: Whisper by OpenAI, MIT licence:{' '}
                        <a
                            href="https://github.com/openai/whisper"
                            target="_blank"
                            rel="noreferrer"
                            className="text-brand underline"
                        >
                            model and licence
                        </a>
                    </p>
                    {uniqueModels.map((model) => (
                        <p key={model.downloadId}>
                            Translation: {model.multilingual ? 'M2M100' : model.label} by {model.author}, licence{' '}
                            {model.licence}:{' '}
                            <a href={model.source} target="_blank" rel="noreferrer" className="text-brand underline">
                                model and licence
                            </a>
                        </p>
                    ))}
                </div>
                {tool.speech && (
                    <DownloadRows
                        ids={[tool.speech.downloadId, ...tool.translationIds]}
                        compact
                        className="border-t border-dashed border-gray-200 pt-4"
                    />
                )}
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                    <input
                        type="checkbox"
                        className="size-4"
                        checked={tool.readAloud}
                        onChange={(event) => tool.setReadAloud(event.target.checked)}
                    />
                    Read each translation aloud with this device’s offline voices
                </label>
            </section>

            <section className="panel min-w-0 space-y-4 p-4 sm:p-6">
                <StepHeading step={2}>Talk</StepHeading>
                <p className="text-sm text-gray-600">
                    Press the button for the language about to be spoken, speak, then press Stop. Short turns of a
                    sentence or two work best; a turn stops by itself after {MAX_TURN_SECONDS} seconds. Ask the other
                    person before you record them.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">{(['a', 'b'] as const).map(speakButton)}</div>
                {!tool.ready && (
                    <p className="text-sm text-gray-600">
                        Download the models above first. They are saved for offline use.
                    </p>
                )}
                {(tool.phase === 'loading' || tool.phase === 'listening' || tool.phase === 'translating') && (
                    <div
                        className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4"
                        role="status"
                        aria-live="polite"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <p className="min-w-0 flex-1 text-sm text-ink">{STATUS[tool.phase]}</p>
                            <Button size="sm" variant="outline" className="h-11" onClick={tool.cancel}>
                                Cancel
                            </Button>
                        </div>
                        {tool.phase === 'loading' && (
                            <Progress
                                value={tool.loadPercent}
                                className="h-2"
                                aria-label="Loading the speech model"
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

                {tool.turns.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">
                        The conversation appears here, newest turn first, each with what was said and its translation.
                    </p>
                ) : (
                    <ol className="space-y-3" aria-label="Conversation, newest first">
                        <AnimatePresence initial={false}>
                            {[...tool.turns].reverse().map((turn) => {
                                const voice = tool.voiceOf(turn.to);
                                return (
                                    <motion.li
                                        key={turn.id}
                                        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                                        className={cn(
                                            'max-w-[92%] space-y-1.5 rounded-xl border p-4 sm:max-w-[80%]',
                                            turn.side === 'a'
                                                ? 'border-gray-200 bg-surface'
                                                : 'ml-auto border-primary/30 bg-primary-50',
                                        )}
                                    >
                                        <p className="text-xs text-gray-600">
                                            {LANGUAGES[turn.from]} to {LANGUAGES[turn.to]}
                                        </p>
                                        <p className="text-base text-ink" lang={turn.to}>
                                            {turn.translated}
                                        </p>
                                        <p className="text-sm text-gray-600" lang={turn.from}>
                                            {turn.heard}
                                        </p>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-11"
                                            disabled={!voice}
                                            onClick={() => tool.speak(turn)}
                                            title={
                                                voice
                                                    ? undefined
                                                    : `This device has no offline ${LANGUAGES[turn.to]} voice`
                                            }
                                        >
                                            <SpeakerHigh className="mr-2 size-4" weight="bold" aria-hidden />
                                            {voice ? 'Play' : 'No offline voice'}
                                        </Button>
                                    </motion.li>
                                );
                            })}
                        </AnimatePresence>
                    </ol>
                )}
                {tool.turns.length > 0 && (
                    <div className="flex flex-wrap gap-3 border-t border-dashed border-gray-200 pt-4">
                        <Button variant="outline" className="h-11" onClick={() => void copy()}>
                            <Copy className="mr-2 size-4" weight="bold" aria-hidden />
                            Copy conversation
                        </Button>
                        <Button variant="outline" className="h-11" onClick={tool.clear} disabled={busy}>
                            <Trash className="mr-2 size-4" weight="bold" aria-hidden />
                            Clear
                        </Button>
                    </div>
                )}
            </section>
        </div>
    );
}
