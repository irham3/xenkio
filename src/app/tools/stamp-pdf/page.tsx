import { Metadata } from 'next';
import { StampPdfClient } from './stamp-pdf-client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Stamp PDF | Free Online PDF Stamp Tool',
    description:
        'Add stamps to PDF documents online for free. Use approval stamps, date stamps, checklists, notes, or cost stamps. No registration required.',
    keywords: [
        'stamp pdf',
        'pdf stamp',
        'pdf approval stamp',
        'pdf checklist',
        'add stamp to pdf',
        'free pdf stamping tool',
    ],
};

export default function StampPdfPage() {
    return (
        <ToolPage
            slug="stamp-pdf"
            name={'Stamp PDF'}
            category="BusinessApplication"
            description={
                'Add stamps to PDF documents directly in your browser. Approval, date, checklist, notes, and cost stamps.'
            }
            features={[
                'Approval stamps (Approved, Rejected, Draft, Confidential, Reviewed)',
                'Date stamps',
                'Checklist stamps with checkable items',
                'Notes stamps with free text',
                'Cost/Fee stamps',
                'Drag and resize stamps',
                'Rotation and opacity',
                'Copy a stamp to all pages',
                'Multi-page support',
                'Switch between PDFs',
                'Download stamped PDF',
            ]}
            tool={<StampPdfClient />}
        >
            <GuideSection title="In the downloaded file">
                <p>Each stamp is added to the page as an image, so its text cannot be selected or searched.</p>
                <p>A stamp is a visual mark, not a certificate-based digital signature.</p>
            </GuideSection>
        </ToolPage>
    );
}
