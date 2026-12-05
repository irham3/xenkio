import { Metadata } from 'next';
import { MatrixCalculator } from '@/features/matrix-calculator/components/matrix-calculator';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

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
    return (
        <ToolPage
            slug="matrix-calculator"
            name="Matrix Calculator"
            category="EducationApplication"
            features={[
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
            ]}
            tool={<MatrixCalculator />}
        >
            <ToolGuide
                title={'What can the Matrix Calculator compute?'}
                summary={
                    'Matrix Calculator takes one or two matrices up to 8 × 8 and returns results such as determinant, inverse, rank, row reduction or product, using exact fractions in your browser.'
                }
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
        </ToolPage>
    );
}
