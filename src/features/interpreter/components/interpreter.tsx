'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowsLeftRight, Microphone, Stop } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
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
            <label htmlFor={id} className="block font-medium text-ink">
                {label}
            </label>
            <select
                id={id}
                className="field w-full"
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
            <button
                key={side}
                type="button"
                className={cn(
                    recording || side === 'a' ? 'btn-primary' : 'btn-secondary',
                    'min-h-16 min-w-0 flex-1 text-lg',
                    recording && 'bg-red-700',
                )}
                disabled={!tool.ready || (busy && !recording)}
                onClick={() => (recording ? tool.stop() : tool.start(side))}
                aria-label={recording ? `Stop and translate from ${language}` : `Speak ${language}`}
            >
                {recording ? (
                    <>
                        <Stop className="size-5" weight="fill" aria-hidden />
                        Stop <span className="font-mono tabular-nums">{clock(tool.seconds)}</span>
                    </>
                ) : (
                    <>
                        <Microphone className="size-5" weight="bold" aria-hidden />
                        Speak {language}
                    </>
                )}
            </button>
        );
    };

    return (
        <Spread>
            <Leaf title="Languages and models">
                <div className="flex items-end gap-2">
                    <LanguageSelect
                        id="interpreter-a"
                        label="You speak"
                        value={a}
                        onChange={(language) => tool.setLanguage('a', language)}
                        disabled={busy}
                    />
                    <button
                        type="button"
                        className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-washi-deep disabled:opacity-40"
                        onClick={tool.swap}
                        disabled={busy}
                        aria-label="Swap the two languages"
                    >
                        <ArrowsLeftRight className="size-5" weight="bold" aria-hidden />
                    </button>
                    <LanguageSelect
                        id="interpreter-b"
                        label="They speak"
                        value={b}
                        onChange={(language) => tool.setLanguage('b', language)}
                        disabled={busy}
                    />
                </div>
                {tool.speech && <DownloadRows ids={[tool.speech.downloadId, ...tool.translationIds]} compact />}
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
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
                    <input
                        type="checkbox"
                        className="size-[1.125rem] shrink-0 accent-primary"
                        checked={tool.readAloud}
                        onChange={(event) => tool.setReadAloud(event.target.checked)}
                    />
                    Read each translation aloud with this device’s offline voices
                </label>
                <div className="space-y-1 text-[0.9375rem] text-gray-600">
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
            </Leaf>

            <Leaf
                title="Conversation"
                actions={
                    tool.turns.length > 0 && (
                        <>
                            <button type="button" className="link-action" onClick={() => void copy()}>
                                Copy conversation
                            </button>
                            <button type="button" className="link-action" onClick={tool.clear} disabled={busy}>
                                Clear
                            </button>
                        </>
                    )
                }
            >
                <div className="flex flex-col gap-3 sm:flex-row">{(['a', 'b'] as const).map(speakButton)}</div>
                <p className="text-[0.9375rem] text-pretty text-gray-600">
                    {tool.ready ? '' : 'Download the models first. They are saved for offline use. '}Press the button
                    for the language about to be spoken, speak, then press Stop. Short turns of a sentence or two work
                    best; a turn stops by itself after {MAX_TURN_SECONDS} seconds. Ask the other person before you
                    record them.
                </p>
                {(tool.phase === 'loading' || tool.phase === 'listening' || tool.phase === 'translating') && (
                    <div className="space-y-2" role="status" aria-live="polite">
                        <div className="flex flex-wrap items-center justify-between gap-x-4">
                            <p className="min-w-0 flex-1 text-ink">{STATUS[tool.phase]}</p>
                            <button type="button" className="link-action" onClick={tool.cancel}>
                                Cancel
                            </button>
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
                {tool.error && <ErrorSlip>{tool.error}</ErrorSlip>}

                {tool.turns.length === 0 ? (
                    <div aria-hidden="true" className="theme-fixed flex flex-1 flex-col justify-center gap-4 py-4">
                        <span className="max-w-[75%] -rotate-1 bg-white px-4 py-3 text-lg text-[#0a1a2a] shadow-md">
                            Selamat pagi
                        </span>
                        <span className="max-w-[75%] rotate-1 self-end bg-[#ffe08a] px-4 py-3 text-lg text-[#0a1a2a] shadow-md">
                            Good morning
                        </span>
                    </div>
                ) : (
                    <ol className="space-y-4" aria-label="Conversation, newest first">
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
                                            'theme-fixed max-w-[88%] space-y-1 px-4 py-3 text-[#0a1a2a] shadow-md',
                                            turn.side === 'a'
                                                ? '-rotate-[0.6deg] bg-white'
                                                : 'ml-auto rotate-[0.6deg] bg-[#ffe08a]',
                                        )}
                                    >
                                        <p className="text-[0.9375rem] text-[#3f4650]">
                                            {LANGUAGES[turn.from]} to {LANGUAGES[turn.to]}
                                        </p>
                                        <p className="text-lg font-semibold" lang={turn.to}>
                                            {turn.translated}
                                        </p>
                                        <p className="text-[#3f4650]" lang={turn.from}>
                                            {turn.heard}
                                        </p>
                                        <button
                                            type="button"
                                            className="min-h-11 font-semibold underline underline-offset-4 disabled:no-underline disabled:opacity-60"
                                            disabled={!voice}
                                            onClick={() => tool.speak(turn)}
                                            title={
                                                voice
                                                    ? undefined
                                                    : `This device has no offline ${LANGUAGES[turn.to]} voice`
                                            }
                                        >
                                            {voice ? 'Play' : 'No offline voice'}
                                        </button>
                                    </motion.li>
                                );
                            })}
                        </AnimatePresence>
                    </ol>
                )}
            </Leaf>
        </Spread>
    );
}
