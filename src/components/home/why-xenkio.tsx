import Link from 'next/link';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { REPO_URL } from '@/data/site';

// Every row is a public claim: change it before the facts change.
const ROWS = [
    { topic: 'Your file', xenkio: 'Stays on your device', usual: 'Is uploaded to their server' },
    { topic: 'Limits', xenkio: 'No daily count or paid tier', usual: 'Often capped until you pay' },
    { topic: 'Account', xenkio: 'None', usual: 'Often needed for full access' },
    { topic: 'Without internet', xenkio: 'Saved tools keep working', usual: 'Stops working' },
    { topic: 'The code', xenkio: 'Open source, run your own copy', usual: 'Usually closed' },
];

/** What sets Xenkio apart from sites that process files on a server. */
export function WhyXenkio() {
    return (
        <section aria-labelledby="why" className="mx-auto w-full max-w-[56rem] px-4 py-20 sm:px-8">
            <ScrollReveal className="flex flex-col gap-6">
                <h2
                    id="why"
                    data-reveal=""
                    className="text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
                >
                    Why not just upload it?
                </h2>
                <p data-reveal="" className="mx-auto max-w-2xl text-center text-lg text-gray-600">
                    A contract or a bank statement should not have to visit a stranger&apos;s server to be merged,
                    shrunk or redacted. Xenkio sends the tool to your browser instead.
                </p>
                <div
                    data-reveal=""
                    className="overflow-x-auto rounded-2xl border border-gray-200 bg-surface shadow-soft"
                >
                    <table className="w-full text-left text-sm sm:text-base">
                        <thead>
                            <tr className="border-b border-gray-200 text-ink">
                                <th scope="col" className="p-3 sm:p-4">
                                    <span className="sr-only">Topic</span>
                                </th>
                                <th scope="col" className="bg-washi-deep p-3 font-semibold sm:p-4">
                                    Xenkio
                                </th>
                                <th scope="col" className="p-3 font-semibold sm:p-4">
                                    Typical upload sites
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {ROWS.map((row) => (
                                <tr key={row.topic} className="border-b border-dashed border-gray-200 last:border-0">
                                    <th scope="row" className="p-3 font-medium text-gray-600 sm:p-4">
                                        {row.topic}
                                    </th>
                                    <td className="bg-washi-deep p-3 font-medium text-ink sm:p-4">{row.xenkio}</td>
                                    <td className="p-3 text-gray-600 sm:p-4">{row.usual}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p data-reveal="" className="text-center text-sm text-gray-600">
                    Some tools do need the network.{' '}
                    <Link href="/how-it-works" className="font-semibold text-primary-800 underline underline-offset-4">
                        See which ones
                    </Link>{' '}
                    or{' '}
                    <a href={REPO_URL} className="font-semibold text-primary-800 underline underline-offset-4">
                        read the source
                    </a>
                    .
                </p>
            </ScrollReveal>
        </section>
    );
}
