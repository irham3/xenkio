import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ScientificCalculatorClient } from './client';
import { notFound } from 'next/navigation';

const slug = 'scientific-calculator';

export const metadata: Metadata = {
    title: 'Scientific Calculator',
    description: 'Free scientific calculator with trigonometric, logarithmic, exponential, and factorial functions.',
    keywords: [
        'scientific calculator',
        'online calculator',
        'trigonometry calculator',
        'logarithm calculator',
        'math calculator',
        'sine cosine tangent',
        'factorial calculator',
        'free calculator online',
        'kalkulator ilmiah',
        'kalkulator online',
    ],
    openGraph: {
        title: 'Scientific Calculator | Xenkio Tools',
        description: 'Full-featured scientific calculator with trig, log, power, and factorial functions. Free, instant, no sign-up.',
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

export default function ScientificCalculatorPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Scientific Calculator',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Basic arithmetic operations',
            'Trigonometric functions (sin, cos, tan)',
            'Inverse trigonometric functions',
            'Hyperbolic functions',
            'Logarithms (log, ln, log2)',
            'Powers and roots',
            'Factorial',
            'Constants (π, e)',
            'Percent, modulo and scientific notation',
            'Memory keys and last answer (Ans)',
            'DEG/RAD angle mode',
            'Expression history',
            'Keyboard support',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is safe
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <ScientificCalculatorClient />
            </section>

            {/* SEO Content */}
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="grid md:grid-cols-2 gap-12">
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold text-ink">
                                Full Scientific Functions
                            </h2>
                            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                <p>
                                    <strong className="text-ink">Trigonometry:</strong>{' '}
                                    sin, cos, tan and their inverses (arcsin, arccos, arctan).
                                    Switch between degree and radian mode as needed.
                                </p>
                                <p>
                                    <strong className="text-ink">Logarithms & Exponents:</strong>{' '}
                                    Common log (log₁₀), natural log (ln), log₂, exponential (eˣ),
                                    and arbitrary powers (xⁿ).
                                </p>
                                <p>
                                    <strong className="text-ink">Order of operations:</strong>{' '}
                                    powers come before the minus sign (-2^2 = -4) and are read right
                                    to left (2^3^2 = 512). Multiplication, including implied forms
                                    such as 2π or 2(3), and division are read left to right.
                                </p>
                                <p>
                                    <strong className="text-ink">Other Functions:</strong>{' '}
                                    Square root, cube root, factorial (n!), absolute value,
                                    reciprocal (1/x), and hyperbolic functions (sinh, cosh, tanh).
                                </p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold text-ink">
                                Keyboard Shortcuts
                            </h2>
                            <div className="space-y-1.5 text-sm text-gray-600">
                                {[
                                    { key: '0–9, .', desc: 'Number input' },
                                    { key: '+ − * /', desc: 'Basic operators' },
                                    { key: '( )', desc: 'Parentheses' },
                                    { key: '^', desc: 'Power' },
                                    { key: '!', desc: 'Factorial' },
                                    { key: '%', desc: 'Percent (200+10% = 220)' },
                                    { key: 'p / e', desc: 'π and e' },
                                    { key: 'Shift + E', desc: 'Scientific notation (2E5)' },
                                    { key: 'Enter / =', desc: 'Calculate' },
                                    { key: 'Backspace', desc: 'Delete last character' },
                                    { key: 'Esc / C', desc: 'Clear all' },
                                ].map((s) => (
                                    <div key={s.key} className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
                                        <code className="text-xs bg-gray-100 px-2 py-0.5 rounded font-mono text-gray-700">{s.key}</code>
                                        <span className="text-gray-600">{s.desc}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
