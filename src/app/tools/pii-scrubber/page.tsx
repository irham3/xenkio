import { Metadata } from 'next';
import Link from 'next/link';
import { PiiScrubber } from '@/features/pii-scrubber/components/pii-scrubber';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Remove Personal Data from PDF, Image or Text | PII Scrubber',
    description:
        'Find names, emails, phone numbers, IBANs, card numbers, NIK and NPWP, then black them out of a PDF, picture or text. It runs in your browser.',
    keywords: ['pii scrubber', 'redact personal data', 'anonymize text', 'remove personal information from pdf'],
    alternates: { canonical: '/tools/pii-scrubber' },
};

export default function PiiScrubberPage() {
    return (
        <ToolPage
            slug="pii-scrubber"
            name="PII Scrubber"
            category="UtilitiesApplication"
            description="Find personal data in a PDF, picture or text, check the list and black it out."
            features={['Names, emails, numbers and IDs', 'Burned into the page', 'Review before export', 'No upload']}
            tool={<PiiScrubber />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">Check before you share</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>
                            Detection misses things. Read the result. Addresses, birth places and signatures are not
                            looked for.
                        </li>
                        <li>
                            The name models learned from English news, so they miss more names in other languages and in
                            lists or forms. Type the ones they miss into the box for extra words.
                        </li>
                        <li>
                            An exported PDF is made of page pictures: the text can no longer be selected, and links,
                            forms and metadata are gone.
                        </li>
                        <li>
                            To draw boxes yourself or keep the rest of the text selectable, use{' '}
                            <Link href="/tools/redact-pdf" className="underline">
                                Redact PDF
                            </Link>
                            .
                        </li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
