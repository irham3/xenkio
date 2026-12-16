import { Metadata } from 'next';
import Link from 'next/link';
import { PdfToExcel } from '@/features/pdf-to-excel/components/pdf-to-excel';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'PDF Tables to Excel | Convert PDF to XLSX or CSV Online',
    description:
        'Pull tables out of a PDF into Excel or CSV in your browser. Move the column splits, preview every cell and download. The file is not uploaded.',
    keywords: ['pdf to excel', 'pdf table to excel', 'pdf to xlsx', 'extract table from pdf', 'pdf to csv'],
    alternates: { canonical: '/tools/pdf-to-excel' },
};

export default function PdfToExcelPage() {
    return (
        <ToolPage
            slug="pdf-to-excel"
            name="PDF Tables to Excel"
            category="UtilitiesApplication"
            description="Find the tables in a PDF, adjust their columns and save them as XLSX or CSV."
            features={['Tables over several pages', 'Adjustable column splits', 'XLSX and CSV', 'No upload']}
            tool={<PdfToExcel />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">What it can and cannot read</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>
                            Scanned pages are pictures with no text in them, so they cannot be read here. Run them
                            through{' '}
                            <Link href="/tools/searchable-pdf" className="underline">
                                Searchable PDF
                            </Link>{' '}
                            first, then check the cells: OCR can misread characters.
                        </li>
                        <li>
                            Columns are found from the space between them. Check the splits when columns sit very close
                            together.
                        </li>
                        <li>A cell whose text wraps over two lines becomes two rows.</li>
                        <li>
                            Only plain numbers such as 1250 or 4.5 become Excel numbers. Figures with thousands
                            separators stay as text, because 1.250 and 1,250 mean different things in different places.
                        </li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
