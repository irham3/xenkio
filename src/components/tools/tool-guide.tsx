export interface ToolGuideProps {
    /** Heading in question form, e.g. "What does Merge PDF do?" */
    title: string;
    /** Answer-first paragraph that makes sense on its own. */
    summary: string;
    steps: string[];
    questions: { question: string; answer: string }[];
}

/** Server-rendered text under a tool, so crawlers and AI search can read what it does. */
export function ToolGuide({ title, summary, steps, questions }: ToolGuideProps) {
    return (
        <section className="border-t border-gray-200 print:hidden">
            <div className="mx-auto grid w-full max-w-[74rem] gap-10 px-4 py-12 sm:px-8 lg:grid-cols-2">
                <div className="flex max-w-[65ch] flex-col gap-4">
                    <h2 className="text-xl font-semibold text-ink">{title}</h2>
                    <p className="text-sm leading-relaxed text-gray-600">{summary}</p>
                    <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed text-gray-600">
                        {steps.map((step) => (
                            <li key={step}>{step}</li>
                        ))}
                    </ol>
                </div>
                <div className="flex max-w-[65ch] flex-col gap-6">
                    {questions.map(({ question, answer }) => (
                        <div key={question} className="flex flex-col gap-2">
                            <h2 className="text-base font-semibold text-ink">{question}</h2>
                            <p className="text-sm leading-relaxed text-gray-600">{answer}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
