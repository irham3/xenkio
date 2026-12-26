'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { CodeBlock, Command } from '@/components/developers/code-block';
import { GrowBox } from '@/components/shared/grow-box';
import { Choices } from '@/components/tools/spread';

type Place = 'assistant' | 'terminal' | 'javascript';
type App = 'claude' | 'codex' | 'other';

const PLACES: { value: Place; label: string }[] = [
    { value: 'assistant', label: 'AI assistant' },
    { value: 'terminal', label: 'Terminal' },
    { value: 'javascript', label: 'JavaScript' },
];

const APPS: { value: App; label: string }[] = [
    { value: 'claude', label: 'Claude Code' },
    { value: 'codex', label: 'Codex' },
    { value: 'other', label: 'Cursor and others' },
];

const SERVER = 'npx -y xenkio mcp ~/Documents/pdfs';

const APP_SETUP: Record<App, { code: string; hint: string }> = {
    claude: {
        code: `claude mcp add xenkio -- ${SERVER}`,
        hint: 'Run this once in a terminal. Put your own folder at the end: the assistant can use the files in it and no others.',
    },
    codex: {
        code: `codex mcp add xenkio -- ${SERVER}`,
        hint: 'Run this once in a terminal. Put your own folder at the end: the assistant can use the files in it and no others.',
    },
    other: {
        code: JSON.stringify(
            {
                mcpServers: {
                    xenkio: { command: 'npx', args: ['-y', 'xenkio', 'mcp', '/Users/you/Documents/pdfs'] },
                },
            },
            null,
            2,
        ),
        hint: 'Cursor reads this from .cursor/mcp.json. Claude Desktop and many other apps take the same block in their own settings file. Write the full path of your folder.',
    },
};

const SAMPLE_SCRIPT = `import fs from 'node:fs/promises';
import { mergePdfs, numberPdfPages } from 'xenkio';

const cover = await fs.readFile('cover.pdf');
const report = await fs.readFile('report.pdf');
const merged = await mergePdfs([cover, report]);
const full = await numberPdfPages(merged, {
  pages: '2-',
});
await fs.writeFile('full.pdf', full);`;

const TEXT = 'text-[1.0625rem] leading-relaxed text-gray-700';

function Said({ by, children }: { by: string; children: ReactNode }) {
    return (
        <div className="border-b border-dashed border-[#46627b] py-4 first:pt-0 last:border-0 last:pb-0">
            <p className="text-[#a9c4da]">{by}</p>
            <div className="mt-1">{children}</div>
        </div>
    );
}

function Typed({ command, children }: { command: string; children: ReactNode }) {
    return (
        <div className="border-b border-dashed border-[#46627b] py-4 font-mono text-[0.9375rem] first:pt-0 last:border-0 last:pb-0">
            <p className="text-[#ffe08a]">
                <Command>{`$ ${command}`}</Command>
            </p>
            <div className="mt-2 break-words">{children}</div>
        </div>
    );
}

const RESULTS: Record<Place, ReactNode> = {
    assistant: (
        <>
            <Said by="You">Join cover.pdf and report.pdf, and number the pages from page 2.</Said>
            <Said by="The assistant runs merge_pdf">
                <p className="font-mono text-[0.9375rem] break-words">Saved ~/Documents/pdfs/cover-merged.pdf</p>
            </Said>
            <Said by="The assistant runs number_pdf_pages">
                <p className="font-mono text-[0.9375rem] break-words">
                    Saved ~/Documents/pdfs/cover-merged-numbered.pdf
                </p>
            </Said>
        </>
    ),
    terminal: (
        <>
            <Typed command="npx xenkio merge cover.pdf report.pdf -o full.pdf">Saved /Users/you/pdfs/full.pdf</Typed>
            <Typed command={'echo "Budi: 0812-3456-7890" | npx xenkio redact --terms Budi'}>
                <p>[YOUR WORDS]: [PHONE]</p>
                <p className="text-[#a9c4da]">Replaced: Phone 1, Your words 1</p>
            </Typed>
        </>
    ),
    javascript: (
        <pre
            tabIndex={0}
            role="region"
            aria-label="Sample script"
            className="overflow-x-auto font-mono text-[0.9375rem] leading-loose"
        >
            <code>{SAMPLE_SCRIPT}</code>
        </pre>
    ),
};

function AssistantSetup() {
    const [app, setApp] = useState<App>('claude');
    const { code, hint } = APP_SETUP[app];
    return (
        <>
            <Choices legend="Which app?" showLegend name="developer-app" value={app} options={APPS} onChange={setApp} />
            <CodeBlock code={code} name="Setup for your app" />
            <p className={TEXT}>{hint}</p>
        </>
    );
}

const SETUPS: Record<Place, ReactNode> = {
    assistant: <AssistantSetup />,
    terminal: (
        <>
            <p className={TEXT}>Run it without installing, or install it once and type xenkio.</p>
            <CodeBlock code="npx xenkio help" name="Command to try it" />
            <CodeBlock code="npm install --global xenkio" name="Install command" />
        </>
    ),
    javascript: (
        <>
            <p className={TEXT}>
                Functions take and return bytes, so you decide where files come from. Types included.
            </p>
            <CodeBlock code="npm install xenkio" name="Install command" />
        </>
    ),
};

/** The three ways to use the package: how to set each one up, and what it then does. */
export function SetupSheet() {
    const [place, setPlace] = useState<Place>('assistant');

    const swap = {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.18 },
    };

    return (
        <section aria-labelledby="setup-title" className="paper">
            <div className="paper-sheet grid md:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-4 p-6 sm:p-10">
                    <h2 id="setup-title" className="text-3xl font-semibold tracking-tight text-ink">
                        Set it up
                    </h2>
                    <Choices
                        legend="Where do you want to use it?"
                        showLegend
                        name="developer-place"
                        value={place}
                        options={PLACES}
                        onChange={setPlace}
                    />
                    <GrowBox>
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div key={place} {...swap} className="flex flex-col gap-4">
                                {SETUPS[place]}
                            </motion.div>
                        </AnimatePresence>
                    </GrowBox>
                    <p className="mt-auto text-gray-600">Needs Node.js 22 or later.</p>
                </div>
                <div className="theme-fixed flex min-w-0 flex-col justify-center bg-[#0a1a2a] p-6 text-lg text-white sm:p-10">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div key={place} {...swap}>
                            {RESULTS[place]}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>
        </section>
    );
}
