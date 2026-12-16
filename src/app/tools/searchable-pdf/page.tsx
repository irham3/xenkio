import { Metadata } from 'next';
import { SearchablePdf } from '@/features/searchable-pdf/components/searchable-pdf';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Searchable PDF | Add an OCR Text Layer to Scans',
    description:
        'Make a scanned PDF searchable: OCR adds an invisible text layer so you can search, select and copy. Runs in your browser; the file is not uploaded.',
    keywords: ['searchable pdf', 'ocr pdf', 'make scanned pdf searchable', 'pdf text layer'],
    alternates: { canonical: '/tools/searchable-pdf' },
};

export default function SearchablePdfPage() {
    return (
        <ToolPage
            slug="searchable-pdf"
            name="Searchable PDF"
            category="BusinessApplication"
            description="Add an invisible OCR text layer to scanned PDF pages."
            features={['Search and copy text in scans', 'Pages keep their look', 'Eleven language choices']}
            tool={<SearchablePdf />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">What changes in your PDF</h2>
                    <p className="max-w-[65ch]">
                        Scanned pages look the same as before. The recognised words are laid over them as invisible
                        text, so search, selection and copying work. Pages that already have text are left alone.
                    </p>
                    <p className="max-w-[65ch]">
                        Recognition is not perfect: check anything you copy, especially from faint or crooked scans and
                        from handwriting. Saving changes the file, so a digital signature on it no longer verifies.
                    </p>
                </div>
            </section>
        </ToolPage>
    );
}
