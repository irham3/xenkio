'use client';

import { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/tools/spread';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { toSrt, toVtt } from '@/features/speech-to-text/lib/subtitles';
import { SUPPORTED_LANGUAGES } from '@/features/speech-to-text/constants';
import type { NotesWriter, Meeting } from '../hooks/use-meeting';
import type { BuiltinAI } from '../hooks/use-builtin-ai';
import type { MeetingSettings } from '../hooks/use-meeting-settings';
import { download, transcriptText } from '../lib/export';
import { otherNoteWriters, requiredModels, type ModelOption } from '../lib/models';
import { findSource, parseOutline } from '../lib/notes';
import { MindMap } from './mind-map';
import { ModelPicker } from './model-picker';
import { BuiltinPanel } from './builtin-panel';
import { OllamaPanel } from './ollama-panel';
import { TranscriptView } from './transcript-view';

interface ReviewViewProps {
    meeting: Meeting;
    settings: MeetingSettings;
    onChange: (changes: Partial<MeetingSettings>) => void;
    notesModels: ModelOption[] | null;
    builtin: BuiltinAI;
    speechModels: ModelOption[] | null;
    onNew: () => void;
}

const VIEWS = [
    { value: 'transcript', label: 'Transcript' },
    { value: 'notes', label: 'Notes' },
    { value: 'map', label: 'Mind map' },
] as const;

export function ReviewView({
    meeting,
    settings,
    onChange,
    notesModels,
    builtin,
    speechModels,
    onNew,
}: ReviewViewProps) {
    const { segments, names, notes, writing, task, audioUrl } = meeting;
    const [tab, setTab] = useState<(typeof VIEWS)[number]['value']>('transcript');
    const [activeId, setActiveId] = useState<number | null>(null);
    const audio = useRef<HTMLAudioElement>(null);
    const tree = useMemo(() => parseOutline(notes, 'Meeting'), [notes]);
    const model = notesModels?.find((option) => option.id === settings.notes);
    const ollama = settings.notes === 'ollama';
    const chrome = settings.notes === 'builtin';
    const code = settings.language.split('-')[0];
    const writer: NotesWriter | null = ollama
        ? settings.ollamaModel
            ? { ollama: settings.ollamaModel }
            : null
        : chrome
          ? builtin.availability === 'available'
              ? { builtin: code }
              : null
          : model?.supported
            ? { model }
            : null;
    const [again, setAgain] = useState('');
    const hasText = segments.some((segment) => segment.text.trim());
    const next = speechModels?.find((option) => option.id === again);
    const againIds = next
        ? requiredModels({ live: null, final: next, separateSpeakers: settings.separateSpeakers }, 'file').map(
              (option) => option.downloadId,
          )
        : [];
    const { items } = useDownloads(model ? [...againIds, model.downloadId] : againIds);
    const saved = (id: string) => items[id]?.status === 'saved';
    const missing = (id: string) => items[id] !== undefined && !saved(id);
    const transcribeAgain = () => {
        if (next && (!hasText || window.confirm('Replace the transcript? Your edits to the text will be lost.'))) {
            meeting.retranscribe(next);
        }
    };
    const writerReady = writer !== null && (!('model' in writer) || saved(writer.model.downloadId));
    const blocked = !hasText
        ? 'There is no transcript to write notes from.'
        : writerReady
          ? ''
          : ollama
            ? 'Connect to Ollama and choose a model first.'
            : chrome
              ? 'Chrome’s model is not ready yet.'
              : 'Download the model above first.';
    const strongest = speechModels?.filter((option) => option.supported).at(-1);
    const write = () => {
        if (!writer || (notes && !window.confirm('Replace the current notes?'))) return;
        void meeting.writeNotes(writer, language);
    };
    const language = {
        code,
        name: new Intl.DisplayNames('en', { type: 'language' }).of(code) ?? SUPPORTED_LANGUAGES[0].name,
    };

    const play = (start: number) => {
        const player = audio.current;
        if (!player) return;
        player.currentTime = start;
        void player.play();
    };

    const showSource = (text: string) => {
        const found = findSource(text, segments);
        if (!found) return void toast.info('No matching sentence in the transcript');
        setActiveId(found.id);
        play(found.start);
        setTab('transcript');
    };

    const copy = (text: string) =>
        navigator.clipboard.writeText(text).then(
            () => toast.success('Copied'),
            () => toast.error('Could not copy'),
        );

    const chunks = () => segments.map((s) => ({ start: s.start, end: s.end, text: `${names[s.speaker]}: ${s.text}` }));
    const exports: [string, () => void][] = [
        ['TXT', () => download(transcriptText(segments, names), 'meeting-transcript.txt')],
        ['SRT', () => download(toSrt(chunks()), 'meeting-transcript.srt')],
        ['VTT', () => download(toVtt(chunks()), 'meeting-transcript.vtt')],
    ];

    return (
        <motion.div className="space-y-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-gray-200 pb-4">
                {audioUrl && (
                    <audio
                        ref={audio}
                        src={audioUrl}
                        controls
                        className="h-11 min-w-64 flex-1"
                        aria-label="Meeting recording"
                        onTimeUpdate={(event) => {
                            const now = event.currentTarget.currentTime;
                            const current = segments.findLast((s) => s.start <= now + 0.05);
                            setActiveId(current?.id ?? null);
                        }}
                    />
                )}
                {audioUrl && (
                    <a href={audioUrl} download="meeting-recording.wav" className="link-action">
                        Audio (WAV)
                    </a>
                )}
                <button type="button" onClick={onNew} className="link-action">
                    New meeting
                </button>
                <p className="w-full text-gray-600">
                    Closing this tab erases the meeting. Download the audio, transcript and notes you want to keep.
                </p>
            </div>

            <Choices legend="Show" name="meeting-view" value={tab} options={VIEWS} onChange={setTab} />

            {tab === 'transcript' && (
                <div className="space-y-4">
                    {segments.length > 0 && !hasText && (
                        <p role="status" className="bg-washi-deep p-3 text-ink">
                            No text yet. Your recording is safe: choose a model below and press Transcribe again.
                        </p>
                    )}
                    {hasText && (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="min-w-0 flex-1 basis-64 text-gray-600">
                                Select any line to correct it. The notes are written from this text, so fix wrong words
                                first.
                            </p>
                            <Button variant="outline" onClick={() => setTab('notes')}>
                                Go to notes
                            </Button>
                        </div>
                    )}
                    <TranscriptView meeting={meeting} activeId={activeId} onPlay={play} />
                    {speechModels && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4">
                            <p className="text-gray-600">
                                {hasText && strongest ? `Many words wrong? Try ${strongest.label}.` : 'Speech model'}
                            </p>
                            <Select value={again} onValueChange={setAgain}>
                                <SelectTrigger
                                    className="h-11 w-48 border-gray-300 bg-surface text-ink"
                                    aria-label="Speech model for a new transcript"
                                >
                                    <SelectValue placeholder="Choose a model" />
                                </SelectTrigger>
                                <SelectContent className="z-[100] border bg-surface text-ink shadow-medium">
                                    {speechModels
                                        .filter((option) => option.supported)
                                        .map((option) => (
                                            <SelectItem key={option.id} value={option.id}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                            <Button
                                variant="outline"
                                disabled={!next || writing || !againIds.every(saved)}
                                onClick={transcribeAgain}
                            >
                                Transcribe again
                            </Button>
                            {againIds.some(missing) && (
                                <DownloadRows ids={againIds.filter(missing)} compact className="w-full" />
                            )}
                        </div>
                    )}
                    <div className="flex flex-wrap gap-x-5 border-t border-gray-200 pt-4">
                        <button
                            type="button"
                            disabled={!hasText}
                            onClick={() => copy(transcriptText(segments, names))}
                            className="link-action"
                        >
                            Copy
                        </button>
                        {exports.map(([label, run]) => (
                            <button key={label} type="button" disabled={!hasText} onClick={run} className="link-action">
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'notes' && (
                <div className="space-y-4">
                    <div className="grid items-start gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
                        <div className="space-y-3">
                            {notesModels && (
                                <ModelPicker
                                    legend="Notes model"
                                    hint="Written from your transcript. It can get decisions and tasks wrong, so check them."
                                    name="review-notes"
                                    options={notesModels}
                                    value={settings.notes}
                                    onChange={(value) => onChange({ notes: value })}
                                    disabled={writing}
                                    extras={otherNoteWriters(builtin.availability)}
                                />
                            )}
                            {!ollama && model?.supported && missing(model.downloadId) && (
                                <DownloadRows ids={[model.downloadId]} compact />
                            )}
                            {chrome && <BuiltinPanel builtin={builtin} disabled={writing} />}
                            {ollama && (
                                <OllamaPanel
                                    model={settings.ollamaModel}
                                    onChange={(ollamaModel) => onChange({ ollamaModel })}
                                    disabled={writing}
                                />
                            )}
                            <Button className="w-full" disabled={writing || !writerReady || !hasText} onClick={write}>
                                {writing ? 'Writing…' : notes ? 'Write again' : 'Write notes'}
                            </Button>
                            {!writing && blocked && (!model || model.supported || ollama) && (
                                <p className="text-gray-600">{blocked}</p>
                            )}
                            {writing && (
                                <Button variant="outline" className="w-full" onClick={meeting.stopNotes}>
                                    Stop writing
                                </Button>
                            )}
                            {writing && task && (
                                <p role="status" className="text-gray-600">
                                    {task.label}
                                    {task.percent !== null && `: ${task.percent}%`}
                                </p>
                            )}
                            {!ollama && !chrome && !model?.supported && (
                                <p className="text-gray-600">
                                    This model cannot run on this device. Choose another, use Ollama, or type your own
                                    notes.
                                </p>
                            )}
                        </div>
                        <div className="space-y-3">
                            <textarea
                                value={notes}
                                onChange={(event) => meeting.setNotes(event.target.value)}
                                readOnly={writing}
                                aria-label="Meeting notes in Markdown"
                                placeholder="Notes appear here after you press Write notes. You can also type your own."
                                className="ruled w-full"
                            />
                            <div className="flex flex-wrap gap-x-5">
                                <button
                                    type="button"
                                    disabled={!notes}
                                    onClick={() => copy(notes)}
                                    className="link-action"
                                >
                                    Copy
                                </button>
                                <button
                                    type="button"
                                    disabled={!notes}
                                    onClick={() => download(notes, 'meeting-notes.md')}
                                    className="link-action"
                                >
                                    Markdown
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {tab === 'map' && (
                <>
                    {tree.children.length > 0 ? (
                        <MindMap tree={tree} onSelect={showSource} />
                    ) : (
                        <div className="flex flex-col items-start gap-3 py-4">
                            <p className="text-gray-600">The mind map is drawn from your notes. Write them first.</p>
                            <Button variant="outline" onClick={() => setTab('notes')}>
                                Go to notes
                            </Button>
                        </div>
                    )}
                </>
            )}
        </motion.div>
    );
}
