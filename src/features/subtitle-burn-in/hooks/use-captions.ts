import { useCallback, useState } from 'react';
import { useEngineJob } from '@/features/audio-editor/hooks/use-engine-job';
import { DEFAULT_LANGUAGE } from '@/features/speech-to-text/constants';
import { useWhisper } from '@/features/speech-to-text/hooks/use-whisper';
import { useWhisperModel } from '@/features/speech-to-text/hooks/use-whisper-model';
import { toSrt, toVtt } from '@/features/speech-to-text/lib/subtitles';
import type { TranscriptChunk } from '@/features/speech-to-text/types';
import { cuesFromChunks, parseSubtitles, type Cue } from '../lib/cues';
import { DEFAULT_SIZE, DEFAULT_STYLE, type CaptionStyle } from '../lib/style';
import { canBurnIn, saveVideo } from '../lib/video';

/** Burned into the picture, a track players can switch, or a separate subtitle file. */
export type SaveKind = 'burn' | 'track' | 'srt' | 'vtt';

export interface SavedResult {
    blob: Blob;
    name: string;
}

export interface VideoSize {
    width: number;
    height: number;
}

const baseName = (name: string) => name.replace(/\.[^./\\]+$/, '') || 'video';

/** A video, its captions (transcribed on the device or read from a file), their look and the save. */
export function useCaptions() {
    const [file, setFile] = useState<File | null>(null);
    const [size, setSize] = useState<VideoSize | null>(null);
    const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
    const [model, chooseModel] = useWhisperModel();
    const [cues, setCues] = useState<Cue[]>([]);
    const [style, setStyle] = useState<CaptionStyle>(DEFAULT_STYLE);
    const { busy, error, setError, needsEngine, run, cancel } = useEngineJob();

    const onTranscript = useCallback((result: { chunks: TranscriptChunk[] }) => {
        setCues(cuesFromChunks(result.chunks));
    }, []);
    const whisper = useWhisper(language, model, onTranscript);

    const open = useCallback(
        (next: File) => {
            setFile(next);
            setSize(null);
            setCues([]);
            setError(null);
        },
        [setError],
    );

    const transcribe = useCallback(() => {
        if (file) void whisper.transcribeFiles([file]);
    }, [file, whisper]);

    const importSubtitles = useCallback(
        async (source: File) => {
            const parsed = parseSubtitles(await source.text());
            if (parsed.length === 0) setError('No captions were found in that file. Choose an SRT or VTT file.');
            else {
                setError(null);
                setCues(parsed);
            }
        },
        [setError],
    );

    const editCue = useCallback((index: number, patch: Partial<Cue>) => {
        setCues((current) => current.map((cue, i) => (i === index ? { ...cue, ...patch } : cue)));
    }, []);

    const removeCue = useCallback((index: number) => {
        setCues((current) => current.filter((_, i) => i !== index));
    }, []);

    /** A new look starts at the size that suits it, unless the size was already changed by hand. */
    const changeStyle = useCallback((patch: Partial<CaptionStyle>) => {
        setStyle((current) => {
            const next = { ...current, ...patch };
            if (patch.look && patch.look !== current.look && current.size === DEFAULT_SIZE[current.look]) {
                next.size = DEFAULT_SIZE[patch.look];
            }
            return next;
        });
    }, []);

    const save = useCallback(
        async (kind: SaveKind): Promise<SavedResult | null> => {
            if (!file || cues.length === 0) return null;
            const base = `${baseName(file.name)}-captions`;
            if (kind === 'srt' || kind === 'vtt') {
                const text = kind === 'srt' ? toSrt(cues) : toVtt(cues);
                return {
                    blob: new Blob([text], { type: kind === 'srt' ? 'application/x-subrip' : 'text/vtt' }),
                    name: `${base}.${kind}`,
                };
            }
            const burn = kind === 'burn' && size && canBurnIn(language) ? { style, ...size } : null;
            if (kind === 'burn' && !burn) return null;
            const label = burn ? 'Burning in the captions' : 'Adding the subtitle track';
            const result = await run('export', label, (job) => saveVideo({ video: file, cues, language, burn }, job));
            return result ? { blob: result.blob, name: `${base}.${result.ext}` } : null;
        },
        [file, cues, size, language, style, run],
    );

    return {
        file,
        size,
        setSize,
        language,
        setLanguage,
        model,
        chooseModel,
        whisper,
        cues,
        style,
        busy,
        error,
        setError,
        needsEngine,
        cancel,
        open,
        transcribe,
        importSubtitles,
        editCue,
        removeCue,
        changeStyle,
        save,
    };
}
