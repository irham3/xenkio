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
                summary={'Matrix Calculator takes one or two matrices of up to 8 × 8 and returns a transpose, sum, difference, product, scalar multiple, determinant, inverse, trace, rank, reduced row echelon form or integer power. It calculates with exact fractions inside your browser.'}
                steps={[
                    'Pick a card under Select Operation, such as Determinant or Row Reduce.',
                    'Set the matrix size and type values into Matrix A, plus Matrix B for addition, subtraction or multiplication.',
                    'Press the Calculate button to see the result.',
                    'Tick Exact fractions if you want fraction output, then use Copy.',
                ]}
                questions={[
                    {
                        question: 'What kinds of numbers can I enter in a cell?',
                        answer: 'Cells accept whole numbers, decimals with a point or comma, scientific notation such as 1e-3, and fractions such as 3/4, up to 40 characters each. Empty cells count as zero. You can also paste a block of cells copied from a spreadsheet.',
                    },
                    {
                        question: 'How does it decide that a matrix has no inverse?',
                        answer: 'It runs Gauss-Jordan elimination on the matrix joined to an identity matrix, using exact fraction arithmetic. If the rank is lower than the matrix size, the determinant is exactly zero and the tool reports that the matrix is not invertible. No rounding tolerance is involved.',
                    },
                    {
                        question: 'How high can the matrix power go?',
                        answer: 'The exponent must be a whole number from -50 to 50 and the matrix must be square. A power of zero gives the identity matrix. Negative powers first invert the matrix, so they fail when the matrix is singular.',
                    },
                ]}
            />
        </>
    );
}
