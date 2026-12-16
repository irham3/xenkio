import { Metadata } from 'next';
import Link from 'next/link';
import { OfficeToPdf } from '@/features/office-to-pdf/components/office-to-pdf';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Excel, PowerPoint and Word to PDF with the Real Layout, No Upload',
    description:
        'Convert DOCX, XLSX and PPTX to PDF with LibreOffice running in your browser. Headers, page breaks, tables and slides stay in place. Nothing is uploaded.',
    keywords: ['excel to pdf', 'powerpoint to pdf', 'xlsx to pdf offline', 'pptx ke pdf'],
    alternates: { canonical: '/tools/office-to-pdf' },
};

export default function OfficeToPdfPage() {
    return (
        <ToolPage
            slug="office-to-pdf"
            name="Office to PDF"
            category="UtilitiesApplication"
            description="Word, Excel and PowerPoint files to PDF, laid out by LibreOffice on your device."
            features={['DOCX, XLSX and PPTX', 'Page layout kept', 'Selectable text', 'No upload']}
            tool={<OfficeToPdf />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">What to expect</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>
                            The first download is about 78 MB. Converting takes over 1 GB of memory, so it suits a
                            computer better than a phone.
                        </li>
                        <li>
                            The layout is LibreOffice’s. It can differ from Microsoft Office where a font is missing:
                            Calibri, Cambria, Arial and Times New Roman are replaced by fonts of the same widths.
                        </li>
                        <li>
                            A spreadsheet shows the formula results saved in the file; they are not worked out again.
                        </li>
                        <li>Chinese, Japanese, Korean and Indian scripts have no font here and will not show.</li>
                        <li>
                            For a Word file on a phone, the much lighter{' '}
                            <Link href="/tools/word-to-pdf" className="text-brand underline">
                                Word to PDF
                            </Link>{' '}
                            may be enough.
                        </li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
