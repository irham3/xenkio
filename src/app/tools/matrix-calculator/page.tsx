import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import MatrixCalculatorClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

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
            'Exact fraction arithmetic for matrices up to 8 × 8',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <MatrixCalculatorClient />
            </div>
            <ToolGuide
                title={'What can the Matrix Calculator compute?'}
                summary={'Matrix Calculator takes one or two matrices up to 8 × 8 and returns results such as determinant, inverse, rank, row reduction or product, using exact fractions in your browser.'}
                questions={[
                    {
                        question: 'What kinds of numbers can I enter?',
                        answer: 'Cells accept whole numbers, decimals with a point or comma, scientific notation and fractions such as 3/4, up to 40 characters each. Empty cells count as zero.',
                    },
                    {
                        question: 'How high can the matrix power go?',
                        answer: 'Exponents are whole numbers from -50 to 50 on a square matrix. Negative powers invert the matrix first, so they fail when it is singular.',
                    },
                ]}
            />
        </>
    );
}
