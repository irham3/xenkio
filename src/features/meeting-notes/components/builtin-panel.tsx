'use client';

import { CheckCircle, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { BUILTIN_AI_POLICY } from '@/data/credits';
import type { BuiltinAI } from '../hooks/use-builtin-ai';

/** Shown under the model choices while Chrome's built-in AI is the chosen one. */
export function BuiltinPanel({ builtin, disabled }: { builtin: BuiltinAI; disabled?: boolean }) {
    const { availability, percent, download } = builtin;
    return (
        <div className="space-y-2 text-[0.9375rem] text-gray-600">
            {availability === 'available' && (
                <p role="status" className="flex items-center gap-1.5 text-success-700">
                    <CheckCircle className="size-4" weight="bold" aria-hidden="true" />
                    Ready. Notes are written on this device.
                </p>
            )}
            {(availability === 'downloadable' || availability === 'downloading') && (
                <>
                    <p>
                        Chrome has to download its model first. It is shared by every site, can be several GB, and
                        Chrome asks for 22 GB of free disk space.
                    </p>
                    <Button variant="outline" size="sm" onClick={download} disabled={disabled || percent !== null}>
                        <DownloadSimple className="mr-2 size-4" weight="bold" />
                        {percent === null ? 'Download with Chrome' : `Downloading: ${percent}%`}
                    </Button>
                </>
            )}
            <p>
                Gemini Nano is Google’s model, covered by the{' '}
                <a className="underline underline-offset-4" href={BUILTIN_AI_POLICY}>
                    Generative AI Prohibited Uses Policy
                </a>
                .
            </p>
        </div>
    );
}
