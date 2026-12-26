import type { Metadata } from 'next';
import Link from 'next/link';
import { CodeBlock } from '@/components/developers/code-block';
import { SetupSheet } from '@/components/developers/setup-sheet';
import { InfoPage } from '@/components/layout/info-page';
import { Fold } from '@/components/shared/fold';
import { REPO_URL } from '@/data/site';
import type * as Sdk from '../../../../packages/xenkio/src';
import { optionsOf } from '../../../../packages/xenkio/src/options';
import { TOOLS, type Tool } from '../../../../packages/xenkio/src/tools';

export const metadata: Metadata = {
    title: 'MCP server, command line and JavaScript library',
    description:
        'Use Xenkio from an AI assistant, a terminal or your own code: read documents as Markdown, merge and split PDFs, redact personal data and convert JSON on your own computer.',
    alternates: { canonical: '/developers' },
};

const HEADING = 'text-3xl font-semibold tracking-tight text-balance text-ink';
const BODY = 'text-[1.0625rem] leading-relaxed text-gray-700';
const LINK = 'font-medium text-brand underline underline-offset-4';
const SPLIT = 'grid gap-4 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-14';

const GROUPS: Record<Tool['group'], string> = {
    Documents: 'Read documents',
    'Images and audio': 'Images and audio',
    PDF: 'PDF tools',
    'Text and data': 'Text and data tools',
};

/** One entry per exported function, or the type check fails. */
const FUNCTIONS: Record<keyof typeof Sdk, string> = {
    documentToMarkdown: 'Reads a PDF, Word, Excel, PowerPoint, HTML or CSV file as Markdown.',
    searchDocument: 'Finds the passages that match some words, with their pages.',
    outlineDocument: 'Lists the headings with their pages, and the length of the document.',
    convertImage: 'Resizes, converts or compresses an image.',
    removeBackground: 'Cuts the subject out of a photo.',
    transcribeAudio: 'Writes down what is said in audio or video, with times.',
    findNames: 'Finds names of people in text, to pass to redactPersonalData.',
    mergePdfs: 'Joins PDFs, and can fit every page onto A4, Letter or Legal.',
    splitPdf: 'Splits by page ranges, into single pages, or by file size.',
    rotatePdf: 'Turns all or some pages.',
    watermarkPdf: 'Draws text over or under the pages.',
    numberPdfPages: 'Prints page numbers and stores them as page labels.',
    readPdfMetadata: 'Reads the title, author, dates and whether the file is signed.',
    setPdfMetadata: 'Changes the properties you name.',
    removePdfMetadata: 'Removes the properties, XMP and leftovers of earlier versions.',
    findPersonalData: 'Lists emails, phone and card numbers with their positions.',
    redactPersonalData: 'Replaces them with labels and counts each kind.',
    jsonToCsv: 'Turns an array of objects into CSV.',
    formatJson: 'Formats, sorts or minifies, and keeps every digit of long numbers.',
    formatSql: 'Formats SQL for 16 dialects.',
    formatYaml: 'Checks and formats YAML.',
    yamlToJson: 'Converts YAML to JSON and warns about what JSON cannot hold.',
    jsonToYaml: 'Converts JSON to YAML.',
    hash: 'SHA-2, SHA-3, RIPEMD-160, and SHA-1 or MD5 for old checksums.',
};

const LIMITS = [
    {
        title: 'Your files stay on your computer',
        body: 'The package has no server to send them to and collects no analytics. npm downloads the package itself the first time.',
    },
    {
        title: 'The assistant works in the folders you name',
        body: 'It cannot read or save anything outside them, even through a link inside the folder. It never replaces an existing file.',
    },
    {
        title: 'What a tool returns goes to your assistant',
        body: 'That text becomes part of the conversation, and most assistants run in the cloud. For private text, ask for the result to be saved to a file. Then the assistant sees only the file name and the counts.',
    },
];

function ToolRow({ tool }: { tool: Tool }) {
    return (
        <Fold
            label={
                <span className="flex flex-wrap items-baseline justify-between gap-x-4 pr-2">
                    {tool.title}
                    <code className="font-mono text-[0.9375rem] font-normal text-gray-600">{tool.command}</code>
                </span>
            }
        >
            <div className="flex flex-col gap-4 pb-6">
                <p className={`${BODY} max-w-prose`}>
                    {tool.description} Assistants know it as <code className="font-mono text-ink">{tool.name}</code>.
                </p>
                <CodeBlock
                    code={`npx ${tool.needs ? `-p xenkio -p ${tool.needs} ` : ''}xenkio ${tool.example}`}
                    name={`${tool.title} example`}
                />
                <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-y-3">
                    {optionsOf(tool)
                        .filter(({ positional }) => !positional)
                        .map(({ flag, help }) => (
                            <div key={flag} className="mb-3 sm:col-span-2 sm:mb-0 sm:grid sm:grid-cols-subgrid">
                                <dt className="font-mono text-[0.9375rem] text-ink">--{flag}</dt>
                                <dd className="text-gray-700">{help}</dd>
                            </div>
                        ))}
                </dl>
            </div>
        </Fold>
    );
}

export default function DevelopersPage() {
    return (
        <InfoPage
            title="Xenkio for your assistant, terminal and code"
            intro="One npm package that turns documents into Markdown an AI reads for fewer tokens, and works on PDFs, images, audio and data, on your own computer"
        >
            <SetupSheet />
            {Object.entries(GROUPS).map(([group, heading]) => (
                <section key={group} className={SPLIT}>
                    <h2 className={HEADING}>{heading}</h2>
                    <div>
                        {TOOLS.filter((tool) => tool.group === group).map((tool) => (
                            <ToolRow key={tool.name} tool={tool} />
                        ))}
                    </div>
                </section>
            ))}
            <section className={SPLIT}>
                <h2 className={HEADING}>What it can reach</h2>
                <dl className="flex flex-col gap-6">
                    {LIMITS.map(({ title, body }) => (
                        <div key={title}>
                            <dt className="text-lg font-semibold text-ink">{title}</dt>
                            <dd className={`${BODY} mt-1 max-w-prose`}>{body}</dd>
                        </div>
                    ))}
                </dl>
            </section>
            <section className={SPLIT}>
                <div className="flex flex-col gap-3">
                    <h2 className={HEADING}>JavaScript functions</h2>
                    <p className={BODY}>All of them run in Node.js. Your editor shows the options of each one.</p>
                </div>
                <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
                    {Object.entries(FUNCTIONS).map(([name, body]) => (
                        <div key={name}>
                            <dt className="font-mono font-medium text-ink">{name}</dt>
                            <dd className="mt-0.5 text-gray-700">{body}</dd>
                        </div>
                    ))}
                </dl>
            </section>
            <section className={SPLIT}>
                <h2 className={HEADING}>What is not in the package</h2>
                <div className={`${BODY} flex max-w-prose flex-col gap-4`}>
                    <p>
                        AI, video, image and PDF redaction tools need a browser, so they are only on{' '}
                        <Link href="/tools" className={LINK}>
                            the website
                        </Link>
                        . There is no web API either: your files would have to be uploaded to a server first.
                    </p>
                    <p>
                        The package has the same licence as the website, AGPL-3.0. Read it before you build the library
                        into software you give to others or run as a service. The{' '}
                        <a href={`${REPO_URL}/tree/master/packages/xenkio`} className={LINK}>
                            source is on GitHub
                        </a>
                        .
                    </p>
                </div>
            </section>
        </InfoPage>
    );
}
