import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import MatrixCalculatorClient from './client';

const slug = 'matrix-calculator';

export const metadata: Metadata = {
    title: 'Matrix Calculator',
    description:
        'Online matrix calculator: transpose, multiplication, inverse, determinant, trace, rank, RREF, and more. Easy to use, runs in browser, no account needed.',
    keywords: [
        'matrix calculator',
        'matrix transpose',
        'matrix inverse',
        'matrix determinant',
        'matrix multiplication',
        'matrix rank',
        'reduced row echelon form',
        'rref calculator',
    ],
    openGraph: {
        title: 'Matrix Calculator | Xenkio',
        description:
            'Online matrix operations: transpose, multiplication, inverse, determinant, trace, rank, and more.',
        type: 'website',
        images: [
            {
                url: '/og-image.jpg',
                width: 1200,
                height: 630,
                alt: 'Xenkio | Free Browser-Based Tools',
                type: 'image/jpeg',
            },
        ],
    },
};

export default function MatrixCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Matrix Calculator',
        applicationCategory: 'EducationApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Matrix transpose',
            'Matrix multiplication (A × B)',
            'Matrix inverse',
            'Matrix determinant',
            'Matrix addition & subtraction',
            'Scalar multiplication',
            'Trace & matrix rank',
            'Reduced row echelon form',
            'Matrix power',
            'Exact decimal and fraction results up to 8 × 8',
        ],
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <MatrixCalculatorClient />
        </div>
    );
}
