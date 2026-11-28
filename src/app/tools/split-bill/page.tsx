import { Metadata } from 'next';
import SplitBillClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

export const metadata: Metadata = {
    title: 'Advanced Split Bill Calculator',
    description: 'Split bills unfairly but accurately. Calculate individual shares including tax, service charge, and discounts. Export to PDF and share receipts.',
};

const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Split Bill Calculator",
    "applicationCategory": "FinanceApplication",
    "operatingSystem": "Any",
    "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
    },
    "description": metadata.description,
    "featureList": [
        "Split by item or evenly",
        "Tax, service charge and discount",
        "8 currencies",
        "PDF receipt export",
        "Share summary as text",
    ]
};

export default function SplitBillPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <SplitBillClient />
            </div>
            <ToolGuide
                title="How does the Split Bill calculator work?"
                summary="Split Bill calculates what each person owes on a shared bill. Advanced Split takes names, receipt items, tax, service charge and a discount, then shows a total per person. Simple Split divides one subtotal evenly. Advanced results can be exported as a PDF receipt or shared as plain text."
                steps={[
                    "Choose Advanced Split or Simple Split and set the currency.",
                    "Enter tax, service charge and discount, then add the people sharing the bill.",
                    "Add each item with its quantity and price, and tick who it is split among.",
                    "Check the breakdown, then export the PDF or press Share.",
                ]}
                questions={[
                    {
                        question: "In what order are discount, service charge and tax applied?",
                        answer: "The discount comes off the subtotal first. Service charge is calculated on the discounted amount, and tax is calculated on the discounted amount plus service. A discount larger than the subtotal is capped at the subtotal.",
                    },
                    {
                        question: "What happens to leftover cents when a price does not divide evenly?",
                        answer: "Amounts are split in whole currency units, such as cents or rupiah. Leftover units go to individual sharers one at a time, so the shares add up exactly to the bill. Items with nobody assigned are listed separately and are not charged to anyone.",
                    },
                    {
                        question: "Which currencies are supported?",
                        answer: "Rupiah, US dollar, euro, British pound, Japanese yen, Singapore dollar, Malaysian ringgit and Australian dollar. Rupiah and yen are rounded to whole units, the others to two decimals. No exchange rate conversion is done.",
                    },
                ]}
            />
        </>
    );
}
