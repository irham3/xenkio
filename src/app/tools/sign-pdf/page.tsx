import { Metadata } from 'next';
import SignPdfClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Sign PDF | Free Online PDF Signature Tool',
    description:
        'Sign PDF documents online for free. Draw, type or upload your signature and place it anywhere on your PDF. No registration required.',
    keywords: ['sign pdf', 'virtual signature', 'pdf signature', 'draw signature', 'free online pdf signer'],
};

export default function SignPdfPage() {
    return (
        <ToolPage
            slug="sign-pdf"
            name={'Sign PDF'}
            category="BusinessApplication"
            description={'Sign PDF documents directly in your browser. Secure, fast, and free.'}
            features={[
                'Draw signature',
                'Type signature',
                'Upload signature image',
                'Place signature anywhere',
                'Multi-page support',
                'Download signed PDF',
            ]}
            tool={<SignPdfClient />}
        >
            <GuideSection title="Not a digital signature">
                <p>This places a signature image on the page, not a certificate-based digital signature.</p>
                <p>It does not verify who signed or detect later edits, so check what the recipient accepts.</p>
            </GuideSection>
        </ToolPage>
    );
}
