import { Metadata } from 'next';
import { CvBuilder } from '@/features/cv-builder/components/cv-builder';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'CV and Résumé Builder | Free PDF with Selectable Text',
    description:
        'Fill in a form, watch the CV change and download a PDF with selectable text. Three layouts, A4 or US Letter, and your data stays in your browser.',
    keywords: ['cv builder', 'resume builder', 'cv maker pdf', 'buat cv'],
    alternates: { canonical: '/tools/cv-builder' },
};

export default function CvBuilderPage() {
    return (
        <ToolPage
            slug="cv-builder"
            name="CV Builder"
            category="UtilitiesApplication"
            description="Fill in the form, watch the pages change and download your CV as a PDF."
            features={['Live preview', 'Selectable text', 'Data as JSON', 'No account or upload']}
            tool={<CvBuilder />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">Keeping your CV</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>
                            Nothing is sent anywhere. The CV is forgotten when you close the page unless you tick “Save
                            on this device” or download the data.
                        </li>
                        <li>Open the data file later to carry on, on this device or another.</li>
                        <li>
                            Every layout is one column in reading order, so software that reads CVs gets the text in the
                            order you see it.
                        </li>
                        <li>The fonts cover Latin letters. Arabic, Chinese and other scripts are not drawn.</li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
