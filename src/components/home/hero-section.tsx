import { HeroScene } from '@/components/home/hero-scene';
import { HeroSearch } from '@/components/home/hero-search';
import { TOOLS } from '@/data/tools';

export function HeroSection() {
    return (
        <section className="relative -mt-24 bg-linear-to-b from-sky-paper-top to-sky-paper-bottom pb-64 pt-40 sm:pb-80">
            <HeroScene />
            <div data-hero-copy="" className="relative z-10 flex flex-col items-center gap-5 px-6 text-center">
                <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl lg:text-[4.125rem]">
                    {'Your files stay on your device'.split(' ').map((word, index) => (
                        <span key={`${word}-${index}`} className="hero-word" style={{ animationDelay: `${index * 70}ms` }}>
                            {word}{' '}
                        </span>
                    ))}
                </h1>
                <p className="text-pretty text-lg text-primary-950 sm:text-xl">
                    {TOOLS.length} free tools for files, text and code. Your browser does the work
                </p>
                <div className="mt-8 flex w-full justify-center px-2">
                    <HeroSearch />
                </div>
            </div>
        </section>
    );
}
