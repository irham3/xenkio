import type { ReactNode } from 'react';
import { PaperPage } from '@/components/shared/paper-page';

interface Step {
    title: string;
    body: string;
    background: string;
    scene: ReactNode;
}

const STEPS: Step[] = [
    {
        title: 'You choose a file',
        body: 'The browser reads it into memory with the File API. Choosing a file does not send it anywhere.',
        background: '#cfe6f4',
        scene: (
            <>
                <span className="absolute inset-x-[22%] bottom-0 h-40 rounded-t-lg bg-[#0272ad]" />
                <PaperPage title="Contract" color="#0F4C74" className="absolute bottom-6 -rotate-4" />
                <span className="absolute inset-x-[18%] bottom-0 h-24 rounded-t-lg bg-[#0a89cc]" />
            </>
        ),
    },
    {
        title: 'Your device does the work',
        body: 'JavaScript and WebAssembly process it on your own processor. AI tools run their models in the browser too.',
        background: '#0f2436',
        scene: (
            <span className="flex w-4/5 flex-col gap-4 bg-white pb-6 text-[#0a1a2a]">
                <span className="h-7 bg-[#8fcff2]" />
                <span className="px-5 font-mono font-medium">merge.wasm</span>
                <span className="mx-5 h-3.5 bg-[#dbe5ed]">
                    <span className="block h-full w-3/4 bg-[#0272ad]" />
                </span>
            </span>
        ),
    },
    {
        title: 'You download the result',
        body: 'The new file is created locally and saved straight from the browser.',
        background: '#ffe08a',
        scene: (
            <>
                <PaperPage title="Merged" color="#B83A2B" className="rotate-3" />
                <span className="absolute right-[14%] bottom-8 -rotate-3 bg-[#0a1a2a] px-4 py-1.5 font-semibold text-white">
                    Saved
                </span>
            </>
        ),
    },
];

/** What happens to a file, in three pictures. */
export function StepScenes() {
    return (
        <ol className="grid gap-9 md:grid-cols-3">
            {STEPS.map((step) => (
                <li key={step.title}>
                    <div className="paper">
                        <div
                            aria-hidden="true"
                            className="paper-sheet theme-fixed relative flex h-60 items-center justify-center overflow-hidden"
                            style={{ backgroundColor: step.background }}
                        >
                            {step.scene}
                        </div>
                    </div>
                    <h2 className="mt-5 text-[1.4375rem] font-semibold tracking-tight text-ink">{step.title}</h2>
                    <p className="mt-1.5 text-[1.0625rem] leading-relaxed text-gray-700">{step.body}</p>
                </li>
            ))}
        </ol>
    );
}
