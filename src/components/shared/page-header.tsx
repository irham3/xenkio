import type { ReactNode } from 'react';

/** The sky every inner page opens with. The first sheet of the page overlaps its torn edge. */
export function PageHeader({ title, children }: { title: string; children: ReactNode }) {
    return (
        <header className="relative -mt-24 -mb-28 overflow-x-clip bg-linear-to-b from-sky-paper-top to-sky-paper-bottom pt-36 pb-40 sm:pt-40">
            <picture className="cloud-from-right absolute top-28 right-[-7rem] w-44 sm:right-[4%] sm:w-56">
                <img src="/art/cloud.svg" alt="" className="w-full dark:opacity-15" />
            </picture>
            <div className="relative mx-auto w-full max-w-[74rem] px-4 sm:px-8">
                <h1 className="max-w-3xl text-4xl leading-[1.05] font-bold tracking-tight text-balance text-ink sm:text-[3.25rem]">
                    {title}
                </h1>
                <p className="mt-3 max-w-2xl text-lg text-pretty text-primary-950">{children}</p>
            </div>
            <span aria-hidden="true" className="torn-edge absolute inset-x-0 -bottom-px h-5 bg-washi" />
        </header>
    );
}
