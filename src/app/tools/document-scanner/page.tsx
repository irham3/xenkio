import { Metadata } from 'next';
import { DocumentScanner } from '@/features/document-scanner/components/document-scanner';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Document Scanner Online | Photo to Flat PDF',
    description:
        'Turn phone photos of documents into a flat, clean PDF in your browser: corner detection, perspective correction and several pages. Nothing is uploaded.',
    keywords: ['document scanner', 'photo to pdf', 'scan document online', 'perspective correction', 'scan to pdf'],
    alternates: { canonical: '/tools/document-scanner' },
};

export default function DocumentScannerPage() {
    return (
        <ToolPage
            slug="document-scanner"
            name="Document Scanner"
            category="BusinessApplication"
            description="Turn photos of pages into a flat, clean PDF."
            features={[
                'Finds the corners of the page, adjustable by hand',
                'Perspective correction',
                'Colour, greyscale and black and white',
                'Several pages in one PDF',
            ]}
            tool={<DocumentScanner />}
        >
            <GuideSection title="For a good scan">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Put the page on a surface clearly darker than the paper, with all four corners in view.</li>
                    <li>On a light or busy surface the corners may need dragging into place.</li>
                    <li>Curled and folded pages are not straightened; only the angle of the camera is corrected.</li>
                    <li>The PDF holds pictures of the pages. It has no selectable text.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
