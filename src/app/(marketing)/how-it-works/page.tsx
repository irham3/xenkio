import type { Metadata } from 'next';
import Link from 'next/link';
import { NetworkCheck } from '@/components/how-it-works/network-check';
import { StepScenes } from '@/components/how-it-works/step-scenes';
import { InfoPage } from '@/components/layout/info-page';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { Fold } from '@/components/shared/fold';
import { ToolLink } from '@/components/shared/tool-link';
import { TOOLS } from '@/data/tools';
import { usesNetwork } from '@/lib/network-tools';
import { toolSlug } from '@/lib/tool-slug';

export const metadata: Metadata = {
    title: 'How the tools work in your browser',
    description:
        'Xenkio processes files with JavaScript and WebAssembly inside your browser, so documents and images are not uploaded to a server.',
};

const NETWORK_USES = [
    {
        title: 'Page analytics',
        body: 'Gets page addresses, tool names, searches that found nothing, what was clicked, errors, and masked recordings of how pages are used. For files it gets how many you chose, their type and a rough size such as "1-10 MB", never the files, their names or what is in them. No cookie is set, and Do Not Track and Global Privacy Control switch it off.',
    },
    {
        title: 'Models and engines',
        body: 'Nothing of that size is downloaded until you press its Download button. It comes from this site or a public host such as Hugging Face or jsDelivr, and then the tool works on your file locally.',
    },
    {
        title: 'Google Drive links',
        body: 'When you paste a public link, the browser sends Google only the file ID and downloads the file. Nothing of yours is uploaded.',
    },
];
const HEADING = 'text-3xl font-semibold tracking-tight text-balance text-ink';
const BODY = 'text-[1.0625rem] leading-relaxed text-gray-700';

export default function HowItWorksPage() {
    const networkTools = TOOLS.filter((tool) => usesNetwork(toolSlug(tool)));

    return (
        <InfoPage
            title="How the tools work in your browser"
            intro="Most online file tools upload your document, process it on their server and send it back. Here the code comes to you instead"
        >
            <StepScenes />
            <NetworkCheck />
            <ScrollReveal className="flex flex-col gap-16">
                <section data-reveal="" className="grid gap-4 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-14">
                    <h2 className={HEADING}>What is Xenkio?</h2>
                    <p className={BODY}>
                        Xenkio is a free, open source website with tools for PDFs, images, video, audio, text and code.
                        There is no account to create and no daily limit. File tools such as{' '}
                        <Link href="/tools/merge-pdf" className="font-medium text-brand underline underline-offset-4">
                            Merge PDF
                        </Link>{' '}
                        and{' '}
                        <Link
                            href="/tools/image-compressor"
                            className="font-medium text-brand underline underline-offset-4"
                        >
                            Image Compressor
                        </Link>{' '}
                        run in your browser, so the file stays on your device.
                    </p>
                </section>
                <section data-reveal="" className="grid gap-4 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-14">
                    <div className="flex flex-col gap-3">
                        <h2 className={HEADING}>What does use the network</h2>
                        <p className={BODY}>
                            The site itself loads over the network, and it may be measured with privacy-focused page
                            analytics.
                        </p>
                    </div>
                    <div>
                        {NETWORK_USES.map((use) => (
                            <Fold key={use.title} label={use.title}>
                                <p className={`${BODY} max-w-prose pb-5`}>{use.body}</p>
                            </Fold>
                        ))}
                    </div>
                </section>
                <section data-reveal="" className="flex flex-col gap-4">
                    <h2 className={HEADING}>Tools that need a service or another device</h2>
                    <ul className="-mx-3 grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                        {networkTools.map((tool) => (
                            <li key={tool.slug}>
                                <ToolLink tool={tool} />
                            </li>
                        ))}
                    </ul>
                </section>
            </ScrollReveal>
        </InfoPage>
    );
}
