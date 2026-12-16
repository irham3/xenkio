import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { TOOLS } from '@/data/tools';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { usesNetwork } from '@/lib/network-tools';
import { toolSlug } from '@/lib/tool-slug';

export const metadata: Metadata = {
    title: 'How the tools work in your browser',
    description:
        'Xenkio processes files with JavaScript and WebAssembly inside your browser, so documents and images are not uploaded to a server.',
};

const STEPS = [
    {
        title: 'You choose a file',
        body: 'The browser reads it into memory with the File API. Choosing a file does not send it anywhere.',
    },
    {
        title: 'Your device does the work',
        body: 'JavaScript and WebAssembly process it on your own processor. AI tools run their models in the browser too.',
    },
    {
        title: 'You download the result',
        body: 'The new file is created locally and saved straight from the browser.',
    },
];

export default function HowItWorksPage() {
    const networkTools = TOOLS.filter((tool) => usesNetwork(toolSlug(tool)));

    return (
        <div className="flex min-h-screen flex-col bg-surface">
            <Navbar />
            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-12 px-4 py-16 sm:px-6">
                <div className="flex flex-col gap-4">
                    <h1 className="text-balance text-4xl font-semibold tracking-tight text-gray-950">
                        How the tools work in your browser
                    </h1>
                    <p className="text-lg leading-relaxed text-gray-600">
                        Most online file tools upload your document, process it on their server and send it back. Here
                        the code comes to you instead.
                    </p>
                </div>

                <ScrollReveal className="flex flex-col gap-12">
                    <section data-reveal="" className="flex flex-col gap-3">
                        <h2 className="text-2xl font-semibold text-gray-950">What is Xenkio?</h2>
                        <p className="leading-relaxed text-gray-600">
                            Xenkio is a free, open source website with tools for PDFs, images, video, audio, text and
                            code. There is no account to create and no daily limit. File tools such as{' '}
                            <Link href="/tools/merge-pdf" className="text-primary-700 hover:text-primary-800">
                                Merge PDF
                            </Link>{' '}
                            and{' '}
                            <Link href="/tools/image-compressor" className="text-primary-700 hover:text-primary-800">
                                Image Compressor
                            </Link>{' '}
                            run in your browser, so the file stays on your device.{' '}
                            <Link href="/tools" className="text-primary-700 hover:text-primary-800">
                                See every tool
                            </Link>
                            .
                        </p>
                    </section>

                    <ol className="flex flex-col gap-6">
                        {STEPS.map((step, index) => (
                            <li key={step.title} data-reveal="" className="flex gap-4">
                                <span aria-hidden="true" className="font-mono text-sm leading-7 text-primary-700">
                                    {index + 1}
                                </span>
                                <div>
                                    <h2 className="text-xl font-semibold text-gray-950">{step.title}</h2>
                                    <p className="mt-1 leading-relaxed text-gray-600">{step.body}</p>
                                </div>
                            </li>
                        ))}
                    </ol>

                    <section data-reveal="" className="flex flex-col gap-3">
                        <h2 className="text-2xl font-semibold text-gray-950">What does use the network</h2>
                        <p className="leading-relaxed text-gray-600">
                            The site itself loads over the network, and it may be measured with privacy-focused page
                            analytics, which gets page addresses, tool names and searches that found nothing, never your
                            files or their names. Some tools need an engine or an AI model. Nothing of that size is
                            downloaded until you press its Download button, from this site or a public host such as
                            Hugging Face or jsDelivr, and then the tool works on your file locally. File tools can also
                            fetch a public Google Drive file when you paste its link: the browser sends Google only the
                            file ID and downloads the file, and nothing of yours is uploaded. These tools cannot work
                            without contacting a service or another device:
                        </p>
                        <ul className="grid gap-2 sm:grid-cols-2">
                            {networkTools.map((tool) => (
                                <li key={tool.slug}>
                                    <Link href={tool.href} className="text-primary-700 hover:text-primary-800">
                                        {tool.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section data-reveal="" className="flex flex-col gap-3">
                        <h2 className="text-2xl font-semibold text-gray-950">Check it yourself</h2>
                        <p className="leading-relaxed text-gray-600">
                            Open your browser&apos;s developer tools, switch to the network tab and run a tool. For file
                            tools you will not see your file being sent.
                        </p>
                    </section>
                </ScrollReveal>
            </main>
            <Footer />
        </div>
    );
}
