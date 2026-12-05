import { Metadata } from 'next';
import SignPdfClient from './client';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Sign PDF | Free Online PDF Signature Tool',
    description:
        'Sign PDF documents online for free. Draw, type or upload your signature and place it anywhere on your PDF. No registration required.',
    keywords: ['sign pdf', 'virtual signature', 'pdf signature', 'draw signature', 'free online pdf signer'],
};

export default function SignPdfPage() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <ToolJsonLd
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
            />
            <SignPdfClient />

            <section className="mt-12 space-y-3 border-t border-dashed border-gray-300 pt-10 [&>*]:max-w-2xl">
                <h2 className="text-xl font-semibold tracking-tight text-ink">Not a digital signature</h2>
                <p className="text-sm leading-relaxed text-gray-600">
                    This places a signature image on the page, not a certificate-based digital signature.
                </p>
                <p className="text-sm leading-relaxed text-gray-600">
                    It does not verify who signed or detect later edits, so check what the recipient accepts.
                </p>
            </section>
        </div>
    );
}
