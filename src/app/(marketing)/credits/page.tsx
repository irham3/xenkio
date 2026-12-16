import type { Metadata } from 'next';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { ARTWORK_NOTE, CREDIT_GROUPS, TRADEMARK_NOTE } from '@/data/credits';
import { REPO_URL } from '@/data/site';

export const metadata: Metadata = {
    title: 'Credits and licences',
    description: 'The models, engines, libraries and fonts Xenkio is built with, each with its licence and source.',
    alternates: { canonical: '/credits' },
};

const Link = ({ href, children }: { href: string; children: string }) => (
    <a className="underline underline-offset-2 hover:text-primary-600" href={href}>
        {children}
    </a>
);

export default function CreditsPage() {
    return (
        <div className="flex min-h-screen flex-col bg-surface">
            <Navbar />
            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 py-16 sm:px-6">
                <div className="flex flex-col gap-4">
                    <h1 className="text-balance text-4xl font-semibold tracking-tight text-gray-950">
                        Credits and licences
                    </h1>
                    <p className="text-lg leading-relaxed text-gray-600">
                        Xenkio is open source under <Link href={`${REPO_URL}/blob/master/LICENSE`}>AGPL-3.0</Link>. It
                        uses the work listed here, each under its own licence.
                    </p>
                    <p className="text-gray-600">
                        {ARTWORK_NOTE} {TRADEMARK_NOTE}
                    </p>
                </div>
                {CREDIT_GROUPS.map((group) => (
                    <section key={group.title} className="flex flex-col gap-3">
                        <h2 className="text-2xl font-semibold text-gray-950">{group.title}</h2>
                        <ul className="divide-y divide-dashed divide-gray-200">
                            {group.entries.map((entry) => (
                                <li key={entry.name} className="py-2.5 text-sm text-gray-600 [overflow-wrap:anywhere]">
                                    <span className="font-medium text-ink">
                                        <Link href={entry.url}>{entry.name}</Link>
                                    </span>
                                    : {entry.licence}
                                    {entry.note && <span className="block">{entry.note}</span>}
                                    {entry.also && (
                                        <span className="block">
                                            <Link href={entry.also.url}>{entry.also.label}</Link>
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </main>
            <Footer />
        </div>
    );
}
