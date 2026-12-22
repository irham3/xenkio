import type { ReactNode } from 'react';
import { Fold } from '@/components/shared/fold';
import { JsonLd } from '@/components/shared/json-ld';

export interface ToolGuideProps {
    /** Heading in question form, e.g. "What does Merge PDF do?" */
    title: string;
    /** Answer-first paragraph that makes sense on its own. */
    summary: string;
    questions: { question: string; answer: string }[];
}

/** Server-rendered text under a tool, so crawlers and AI search can read what it does. */
export function ToolGuide({ title, summary, questions }: ToolGuideProps) {
    const faq = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: questions.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
    };

    return (
        <GuideSection title={title}>
            {questions.length > 0 && <JsonLd data={faq} />}
            <p>{summary}</p>
            <div>
                {questions.map(({ question, answer }) => (
                    <Fold key={question} label={question}>
                        <p className="pb-5">{answer}</p>
                    </Fold>
                ))}
            </div>
        </GuideSection>
    );
}

/** One block of reading under a tool: its heading on the left, the text on the right. */
export function GuideSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="mx-auto grid w-full max-w-[74rem] gap-4 px-4 pt-14 sm:px-8 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-14 print:hidden">
            <h2 className="text-2xl font-semibold tracking-tight text-balance text-ink">{title}</h2>
            <div className="flex max-w-[68ch] flex-col gap-4 text-[1.0625rem] leading-relaxed text-gray-700">
                {children}
            </div>
        </section>
    );
}
