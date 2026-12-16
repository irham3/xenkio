import { Metadata } from 'next';
import { RomanNumeralConverter } from '@/features/roman-numeral-converter/components/roman-numeral-converter';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Roman Numeral Converter | Number to Roman and Back',
    description:
        'Convert numbers from 1 to 3999 into Roman numerals and back. Non-standard numerals such as IIII are flagged instead of guessed. Runs in your browser.',
    keywords: ['roman numeral converter', 'number to roman numerals', 'roman to number', 'angka romawi'],
    alternates: { canonical: '/tools/roman-numeral-converter' },
};

export default function RomanNumeralConverterPage() {
    return (
        <ToolPage
            slug="roman-numeral-converter"
            name="Roman Numeral Converter"
            category="UtilitiesApplication"
            description="Convert numbers to Roman numerals and Roman numerals back to numbers."
            features={['Number to Roman numeral', 'Roman numeral to number', 'Flags non-standard numerals']}
            tool={<RomanNumeralConverter />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">How Roman numerals work</h2>
                    <p className="max-w-[65ch]">
                        I is 1, V is 5, X is 10, L is 50, C is 100, D is 500 and M is 1000. Letters add up from large to
                        small. A smaller letter before a larger one subtracts, only in IV, IX, XL, XC, CD and CM. A
                        letter repeats three times at most, so the largest number is 3999 (MMMCMXCIX).
                    </p>
                </div>
            </section>
        </ToolPage>
    );
}
