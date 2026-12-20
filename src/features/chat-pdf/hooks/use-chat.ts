'use client';

import { useEffect, useRef, useState } from 'react';
import { createBuiltinWriter } from '@/features/meeting-notes/lib/builtin-ai';
import { createEngine } from '@/features/meeting-notes/lib/engine';
import type { ModelOption } from '@/features/meeting-notes/lib/models';
import { useLeaveGuard } from '@/lib/leave-guard';
import { openPdf, type OpenPdf } from '@/lib/pdf-preview';
import { embed } from '../lib/embed';
import {
    answerPrompt,
    checkedAnswer,
    isScanned,
    passagesFrom,
    search,
    type Match,
    type Passage,
} from '../lib/passages';
import { readPages } from '../lib/read';
import type { Embedder } from '../models';

/** Who writes the answer: a downloaded model, Chrome's own, or nobody, to show the passages alone. */
export type Writer = ModelOption | 'builtin' | null;

export interface Turn {
    question: string;
    /** Null while being written, and when only the passages were asked for. */
    answer: string | null;
    matches: Match[];
    done: boolean;
}

interface Loaded {
    name: string;
    pdf: OpenPdf;
    passages: Passage[];
}

type Generator = {
    generate: (prompt: string, maxTokens: number, onToken: (text: string) => void) => Promise<string>;
    dispose: () => void;
};

const ANSWER_TOKENS = 220;

export function useChat() {
    const [file, setFile] = useState<Loaded | null>(null);
    const [scanned, setScanned] = useState(false);
    const [turns, setTurns] = useState<Turn[]>([]);
    const [status, setStatus] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const job = useRef<AbortController | null>(null);
    const vectors = useRef<{ model: string; passages: Passage[]; list: Float32Array[] } | null>(null);
    const writer = useRef<{ id: string; generator: Generator } | null>(null);

    const release = () => {
        writer.current?.generator.dispose();
        writer.current = null;
    };
    const stop = () => {
        job.current?.abort();
        job.current = null;
        release();
        setStatus(null);
        setTurns((list) => list.filter((turn) => turn.done));
    };
    useLeaveGuard(status !== null, stop);
    useEffect(
        () => () => {
            job.current?.abort();
            writer.current?.generator.dispose();
        },
        [],
    );
    useEffect(() => () => void file?.pdf.close(), [file]);

    /** Runs one step at a time, and reports why it failed unless it was stopped. */
    const run = async (work: (signal: AbortSignal) => Promise<void>) => {
        job.current?.abort();
        const controller = new AbortController();
        job.current = controller;
        setError(null);
        try {
            await work(controller.signal);
        } catch (failure) {
            if (controller.signal.aborted) return;
            release();
            setTurns((list) => list.filter((turn) => turn.done));
            setError(failure instanceof Error ? failure.message : String(failure));
        } finally {
            if (job.current === controller) setStatus(null);
        }
    };

    const open = (picked: File) =>
        run(async (signal) => {
            setFile(null);
            setTurns([]);
            setScanned(false);
            setStatus('Reading the file…');
            const pdf = await openPdf(picked);
            try {
                const pages = await readPages(pdf.document, signal);
                setScanned(isScanned(pages));
                setFile({ name: picked.name, pdf, passages: passagesFrom(pages) });
            } catch (failure) {
                await pdf.close();
                throw failure;
            }
        });

    const vectorsFor = async (embedder: Embedder, passages: Passage[], signal: AbortSignal) => {
        const kept = vectors.current;
        if (kept?.model === embedder.id && kept.passages === passages) return kept.list;
        const list = await embed(
            embedder,
            passages.map((passage) => passage.text),
            signal,
            (done) => setStatus(`Indexing the file: ${done} of ${passages.length} passages…`),
        );
        vectors.current = { model: embedder.id, passages, list };
        return list;
    };

    const generatorFor = async (choice: ModelOption | 'builtin', signal: AbortSignal) => {
        const id = choice === 'builtin' ? choice : choice.id;
        if (writer.current?.id === id) return writer.current.generator;
        release();
        const generator =
            choice === 'builtin'
                ? await createBuiltinWriter('en')
                : await createEngine(choice, (percent) => setStatus(`Loading the model: ${percent}%`));
        if (signal.aborted) {
            generator.dispose();
            throw signal.reason;
        }
        writer.current = { id, generator };
        return generator;
    };

    const ask = (question: string, embedder: Embedder, choice: Writer) =>
        run(async (signal) => {
            if (!file) return;
            setStatus('Searching the file…');
            const list = await vectorsFor(embedder, file.passages, signal);
            const [asked] = await embed(embedder, [question], signal);
            const matches = search(file.passages, list, asked, embedder.threshold);
            const writes = matches.length > 0 ? choice : null;
            const turn: Turn = { question, answer: null, matches, done: writes === null };
            const show = (changes: Partial<Turn>) =>
                setTurns((all) => [{ ...turn, ...changes }, ...all.filter((each) => each.done)]);
            show({});
            if (writes === null) return;

            setStatus('Loading the model…');
            const generator = await generatorFor(writes, signal);
            signal.throwIfAborted();
            const extract = writes !== 'builtin' && writes.id === 'qwen3-0.6b';
            setStatus(extract ? 'Finding an exact quote…' : 'Writing the answer…');
            const answer = await generator.generate(answerPrompt(question, matches, extract), ANSWER_TOKENS, () => {});
            signal.throwIfAborted();
            show({ answer: checkedAnswer(answer, matches, extract), done: true });
        });

    return { file, scanned, turns, status, error, open, ask, stop };
}
