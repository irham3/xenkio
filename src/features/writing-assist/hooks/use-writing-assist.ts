'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBuiltinAI } from '@/features/meeting-notes/hooks/use-builtin-ai';
import { createBuiltinWriter } from '@/features/meeting-notes/lib/builtin-ai';
import { createEngine } from '@/features/meeting-notes/lib/engine';
import { summaryModels, type GpuSupport } from '@/features/meeting-notes/lib/models';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { ACTIONS, type ActionId } from '../constants';
import { buildPrompt, cleanReply, guessLanguage, tokenBudget } from '../lib/prompts';

export const BUILTIN = 'builtin';
const BEST = 'qwen3-4b';
/**
 * The notes models that rewrite well enough. Gemma 3 1B is left out: it fails to start on this runtime's WebGPU
 * backend in testing, and Qwen3 0.6B stays as the small option for GPUs without 16-bit support.
 */
const WRITING_MODELS = ['qwen3-0.6b', BEST];

interface Writer {
    generate(
        prompt: string,
        maxTokens: number,
        onToken: (text: string) => void,
        repetitionPenalty?: number,
    ): Promise<string>;
    dispose(): void;
}

export type Phase = 'idle' | 'loading' | 'writing';

export function useWritingAssist() {
    const [text, setText] = useState('');
    const [action, setAction] = useState<ActionId>('professional');
    const [chosen, setChosen] = useState<string | null>(null);
    const [gpu, setGpu] = useState<GpuSupport | null>(null);
    const [phase, setPhase] = useState<Phase>('idle');
    const [loadPercent, setLoadPercent] = useState(0);
    const [result, setResult] = useState('');
    /** The text the result was written from, to show beside it. */
    const [source, setSource] = useState('');
    const [error, setError] = useState('');
    const writerRef = useRef<{ key: string; writer: Writer } | null>(null);
    const runRef = useRef(0);

    const language = guessLanguage(text) === 'id' ? 'id' : 'en';
    const builtin = useBuiltinAI(language);
    const models = useMemo(
        () => (gpu ? summaryModels(gpu).filter((model) => WRITING_MODELS.includes(model.id)) : []),
        [gpu],
    );
    const { items } = useDownloads(models.map((model) => model.downloadId));

    useEffect(() => {
        let current = true;
        void detectDevice().then((device) => {
            if (current) setGpu({ webgpu: device.gpu, f16: device.f16 });
        });
        return () => {
            current = false;
        };
    }, []);
    useEffect(() => () => writerRef.current?.writer.dispose(), []);

    // Until the person picks one: a model already downloaded, else Best, else Chrome's own, else Light.
    const fallback =
        models.find((model) => model.supported && items[model.downloadId]?.status === 'saved')?.id ??
        models.find((model) => model.supported && model.id === BEST)?.id ??
        (builtin.availability !== 'unavailable' && builtin.availability !== 'checking' ? BUILTIN : models[0]?.id);
    const model = chosen ?? fallback ?? null;
    const option = models.find((item) => item.id === model);
    const ready =
        model === BUILTIN ? builtin.availability === 'available' : items[option?.downloadId ?? '']?.status === 'saved';

    const dropWriter = () => {
        writerRef.current?.writer.dispose();
        writerRef.current = null;
    };

    const writerFor = async (): Promise<Writer> => {
        const key = model === BUILTIN ? `${BUILTIN}:${language}` : (option?.id ?? '');
        if (writerRef.current?.key === key) return writerRef.current.writer;
        dropWriter();
        setLoadPercent(0);
        let writer: Writer;
        if (model === BUILTIN) writer = await createBuiltinWriter(language);
        else if (option) writer = await createEngine(option, setLoadPercent);
        else throw new Error('Choose a model first.');
        writerRef.current = { key, writer };
        return writer;
    };

    const run = async () => {
        const input = text.trim();
        const chosenAction = ACTIONS.find((item) => item.id === action);
        if (!input || !chosenAction || phase !== 'idle') return;
        const id = ++runRef.current;
        setError('');
        setResult('');
        setSource(input);
        setPhase('loading');
        try {
            const writer = await writerFor();
            if (id !== runRef.current) return;
            setPhase('writing');
            let streamed = '';
            const reply = await writer.generate(
                buildPrompt(chosenAction, input),
                tokenBudget(chosenAction, input),
                (token) => {
                    streamed += token;
                    if (id === runRef.current) setResult(cleanReply(streamed));
                },
                chosenAction.repetitionPenalty,
            );
            if (id === runRef.current) setResult(cleanReply(reply));
        } catch (caught) {
            if (id !== runRef.current) return;
            dropWriter();
            setError(caught instanceof Error ? caught.message : 'Writing failed in this browser.');
        } finally {
            if (id === runRef.current) setPhase('idle');
        }
    };

    const cancel = useCallback(() => {
        runRef.current++;
        // A model cannot be stopped mid-sentence; stopping its worker is how a run ends early.
        writerRef.current?.writer.dispose();
        writerRef.current = null;
        setPhase('idle');
    }, []);

    const choose = (id: string) => {
        if (id === model) return;
        dropWriter();
        setChosen(id);
    };

    const takeResult = () => {
        setText(result);
        setResult('');
    };

    return {
        text,
        setText,
        action,
        setAction,
        model,
        choose,
        models,
        gpu,
        builtin,
        option,
        ready,
        phase,
        loadPercent,
        result,
        source,
        error,
        run: () => void run(),
        cancel,
        takeResult,
    };
}
