import { Metadata } from 'next';
import { IdDocumentReader } from '@/features/id-document/components/id-document-reader';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Passport MRZ Reader: Read Passport Data on Your Device',
    description:
        'Read the name, passport number and dates from a passport photo, checked against its MRZ check digits. Runs in your browser; the photo is never uploaded.',
    keywords: [
        'passport mrz reader',
        'mrz scanner',
        'read passport data',
        'passport ocr',
        'baca mrz paspor',
        'scan paspor',
    ],
    alternates: { canonical: '/tools/id-document-reader' },
};

export default function IdDocumentReaderPage() {
    return (
        <ToolPage
            slug="id-document-reader"
            name="ID Document Reader"
            category="BusinessApplication"
            description="Read the data page of a passport into fields you can check, fix, copy or export."
            features={[
                'Reads the two code lines (MRZ) of a passport',
                'Every field checked against its check digit',
                'Fix any field by hand before you export',
                'Copy JSON, or download .json or .csv',
                'Runs on this device: the photo is never uploaded',
            ]}
            tool={<IdDocumentReader />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">For a good read</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>
                            Lay the passport flat on a darker surface, in even light, with the whole data page in view.
                        </li>
                        <li>
                            Glare on the two code lines is the most common cause of a failed check. Tilt the passport
                            away from the light.
                        </li>
                        <li>
                            A failed check digit means a character was misread. Compare that field with the passport and
                            fix it.
                        </li>
                        <li>Passports only for now. Indonesian KTP and SIM are planned.</li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
