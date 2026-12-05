import { Metadata } from 'next';
import PdfToImageClient from './client';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'PDF to Image Converter',
    description:
        'Convert PDF pages to high-quality images (JPG or PNG) instantly. Secure, client-side conversion requiring no uploads. Free and fast.',
    keywords: ['pdf to image', 'pdf to jpg', 'pdf to png', 'convert pdf', 'online pdf tool', 'pdf converter'],
};

export default function PdfToImagePage() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <ToolJsonLd
                slug="pdf-to-image"
                name={'PDF to Image'}
                category="UtilitiesApplication"
                description={'Convert PDF pages to high-quality JPG or PNG images.'}
                features={['Convert PDF to JPG/PNG', 'High resolution output', 'Batch extraction', 'Privacy focused']}
            />
            <PdfToImageClient />
        </div>
    );
}
