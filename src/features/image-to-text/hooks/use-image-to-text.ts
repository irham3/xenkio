'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useBatch, type BatchJob } from '@/hooks/use-batch';
import { createOcrWorker } from '@/features/pdf-to-word/utils/ocr';
import { tidyText } from '../lib/tidy-text';

export interface OcrText {
    text: string;
    language: string;
}

/** Reads the text of any number of images, one at a time, as soon as they are added. */
export function useImageToText() {
    const [language, setLanguage] = useState('ind+eng');
    const languageRef = useRef(language);
    useEffect(() => {
        languageRef.current = language;
    }, [language]);

    const read = useCallback(async (file: File, { signal, report }: BatchJob): Promise<OcrText> => {
        const used = languageRef.current;
        const worker = await createOcrWorker(used, (message) => {
            if (message.status === 'recognizing text') report(message.progress * 100);
        });
        const stop = () => void worker.terminate();
        signal.addEventListener('abort', stop);
        try {
            const { data } = await worker.recognize(file);
            return { text: tidyText(data.text), language: used };
        } finally {
            signal.removeEventListener('abort', stop);
            await worker.terminate();
        }
    }, []);

    const batch = useBatch<OcrText>(read, { concurrency: 1 });
    return { ...batch, language, setLanguage };
}
