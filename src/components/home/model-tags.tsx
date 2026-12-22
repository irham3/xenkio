'use client';

import { Cube } from '@phosphor-icons/react';
import { useInView } from 'motion/react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRef } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { openModelsDrawer } from '@/lib/models-drawer';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

// The sizes come from the download catalog, which the rest of the page does not need.
const TagSize = dynamic(() => import('./tag-size').then((mod) => mod.TagSize), { ssr: false });

const TAGS = [
    { slug: 'background-remover', text: 'Cut out a person or product' },
    { slug: 'speech-to-text', text: 'Turn a recording into text' },
    { slug: 'translator', text: 'Translate text and subtitles' },
    { slug: 'image-upscaler', text: 'Enlarge a small photo' },
    { slug: 'face-anonymizer', text: 'Blur faces in a photo' },
    { slug: 'pdf-to-word', text: 'Rebuild a PDF as Word' },
];
const TOOL_BY_SLUG = new Map(toolsBySlug(TAGS.map((tag) => tag.slug)).map((tool) => [toolSlug(tool), tool]));

/** The tools that use a model, each with a paper tag saying how much there is to download. */
export function ModelTags() {
    const list = useRef<HTMLUListElement>(null);
    const near = useInView(list, { once: true, margin: '400px' });

    return (
        <section
            aria-labelledby="on-device"
            className="torn-band mt-24 bg-ai py-20 text-white dark:bg-[#0b2f49] [&_:focus-visible]:outline-[#ffe08a]"
        >
            <div className="mx-auto grid w-full max-w-[74rem] items-center gap-10 px-4 sm:px-8 lg:grid-cols-[20rem_1fr] lg:gap-14">
                <div>
                    <h2
                        id="on-device"
                        className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-[2.25rem]"
                    >
                        AI that runs on your own computer
                    </h2>
                    <p className="mt-4 mb-6 text-lg text-[#dcebf6]">
                        These tools use a model that you download once. The size is on the tag, and nothing starts until
                        you press Download.
                    </p>
                    <button
                        type="button"
                        onClick={openModelsDrawer}
                        className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 font-semibold text-[#0a1a2a] transition-colors hover:bg-[#dcebf6]"
                    >
                        <Cube aria-hidden="true" weight="bold" className="size-5" />
                        See all models
                    </button>
                </div>
                <ul ref={list} className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-6">
                    {TAGS.map(({ slug, text }) => {
                        const tool = TOOL_BY_SLUG.get(slug);
                        if (!tool) return null;
                        return (
                            <li key={slug} className="odd:-rotate-1 even:translate-y-2 even:rotate-1">
                                <Link href={tool.href} className="price-tag">
                                    <span className="flex min-h-8 items-center text-xl font-semibold tracking-tight">
                                        {near && <TagSize slug={slug} />}
                                    </span>
                                    <ToolIcon
                                        slug={slug}
                                        categoryId={tool.categoryId}
                                        size={36}
                                        className="mt-3 mb-2"
                                    />
                                    <span className="text-[1.0625rem] leading-tight font-semibold">{tool.title}</span>
                                    <span className="mt-1 text-[0.9375rem] text-[#4b5762]">{text}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}
