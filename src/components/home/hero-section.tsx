import { HeroScene } from '@/components/home/hero-scene';
import { HeroSearch } from '@/components/home/hero-search';
import { HeroSlips } from '@/components/home/hero-slips';
import { ProofLine } from '@/components/home/proof-line';
import { TOOLS } from '@/data/tools';

/** Each word rises on its own; `after` continues the stagger from the line above. */
function Words({ text, after = 0 }: { text: string; after?: number }) {
    const words = text.split(' ');
    return words.map((word, index) => (
        <span key={word} className="hero-word" style={{ animationDelay: `${(after + index) * 70}ms` }}>
            {index < words.length - 1 ? `${word} ` : word}
        </span>
    ));
}

export function HeroSection() {
    return (
        <section className="relative -mt-24 overflow-x-clip bg-linear-to-b from-sky-paper-top to-sky-paper-bottom pb-64 pt-40 sm:pb-80">
            <HeroScene />
            <HeroSlips />
            <div data-hero-copy="" className="relative z-10 flex flex-col items-center gap-5 px-6 text-center">
                <h1 className="text-[clamp(2.3rem,7vw+0.9rem,6.25rem)] font-extrabold leading-[0.98] tracking-[-0.02em] text-ink">
                    <span className="block">
                        <Words text="Your files stay" />
                    </span>{' '}
                    <span className="hero-tape theme-fixed relative text-ink mt-3 inline-block px-[0.3em] pb-[0.1em]">
                        <Words text="on your device" after={3} />
                    </span>
                </h1>
                <p className="text-pretty text-lg text-primary-950 sm:text-xl">
                    {TOOLS.length} free tools for files, text and code. Your browser does the work
                </p>
                <div className="mt-8 flex w-full justify-center px-2">
                    <HeroSearch />
                </div>
                <ProofLine className="mt-1" />
            </div>
        </section>
    );
}
