import { Metadata } from 'next';
import SplitBillClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Advanced Split Bill Calculator',
    description:
        'Split bills unfairly but accurately. Calculate individual shares including tax, service charge, and discounts. Export to PDF and share receipts.',
};

export default function SplitBillPage() {
    return (
        <>
            <ToolJsonLd
                slug="split-bill"
                name={'Split Bill Calculator'}
                category="FinanceApplication"
                description={metadata.description ?? undefined}
                features={[
                    'Split by item or evenly',
                    'Tax, service charge and discount',
                    '8 currencies',
                    'PDF receipt export',
                    'Share summary as text',
                ]}
            />
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <SplitBillClient />
            </div>
            <ToolGuide
                title="How does the Split Bill calculator work?"
                summary="Split Bill takes names, receipt items, tax, service charge and discount and shows what each person owes, exportable as a PDF or text. Simple Split divides a subtotal evenly."
                questions={[
                    {
                        question: 'How are discount, service and tax applied?',
                        answer: 'Discount first, capped at the subtotal; then service on the discounted amount; then tax on that plus service. Unassigned items are not charged to anyone.',
                    },
                    {
                        question: 'Which currencies are supported?',
                        answer: 'IDR, USD, EUR, GBP, JPY, SGD, MYR and AUD, with no exchange conversion. Rupiah and yen round to whole units, others to two decimals.',
                    },
                ]}
            />
        </>
    );
}
