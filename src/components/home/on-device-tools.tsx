import Link from 'next/link';
import { ToolIcon } from '@/components/icons/ki';
import { BG_MODELS } from '@/features/background-remover/constants';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

// Sizes come from the code that downloads them. A tool without a verified size says only that it downloads once.
const ROWS = [
    {
        slug: 'background-remover',
        text: 'Cuts out the subject of a photo with an AI model.',
        download: `First use downloads ${BG_MODELS.standard.size}, then works offline.`,
    },
    {
        slug: 'speech-to-text',
        text: 'Turns audio or video into text or SRT subtitles.',
        // Keep in step with WHISPER_MODELS in src/features/speech-to-text/constants.ts.
        download: 'First use downloads about 80 MB (250 MB for the more accurate model), then works offline.',
    },
    {
        slug: 'edit-pdf',
        text: 'Edits text already in a PDF, scans too through text recognition.',
        download: 'Text recognition data downloads once on first use, then works offline.',
    },
    {
        slug: 'pdf-to-word',
        text: 'Converts a PDF to Word, with text recognition for scanned pages.',
        download: 'The conversion engine and recognition data download once on first use, then work offline.',
    },
    {
        slug: 'face-anonymizer',
        text: 'Finds faces in a photo and blurs or pixelates them.',
        download: 'The face detection model downloads once on first use, then works offline.',
    },
];

export function OnDeviceTools() {
    const tools = toolsBySlug(ROWS.map((row) => row.slug));
    return (
        <section aria-labelledby="on-device" className="relative z-10 mx-auto mt-10 w-full max-w-[74rem] px-4 sm:px-8">
            <div className="flex flex-col gap-5 rounded-[1.875rem] bg-surface p-4 shadow-lift sm:p-6">
                <div className="flex flex-col gap-1 px-2">
                    <h2 id="on-device" className="text-2xl font-semibold tracking-tight text-ink">
                        Runs on your device
                    </h2>
                    <p className="text-gray-700">
                        Your files are not uploaded. These tools use a model on your device.
                    </p>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2">
                    {ROWS.map((row) => {
                        const tool = tools.find((item) => item.slug === row.slug);
                        if (!tool) return null;
                        return (
                            <li key={row.slug}>
                                <Link
                                    href={tool.href}
                                    className="flex h-full items-start gap-4 rounded-2xl border border-gray-200 p-4"
                                >
                                    <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={48} />
                                    <span className="min-w-0">
                                        <span className="block font-semibold text-ink">{tool.title}</span>
                                        <span className="block text-sm text-gray-700">{row.text}</span>
                                        <span className="mt-1 block text-sm text-gray-600">{row.download}</span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}
