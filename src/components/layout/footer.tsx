import Link from 'next/link';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { XenkioLogo } from '@/components/ui/xenkio-logo';
import { CATEGORIES } from '@/data/categories';
import { REPO_URL } from '@/data/site';
import { toolsBySlug } from '@/lib/tool-slug';

const POPULAR = toolsBySlug(['merge-pdf', 'pdf-compressor', 'background-remover', 'image-compressor', 'json-formatter', 'password-generator']);
// Torn paper edge, matching the layers in the home hero.
const TORN = 'polygon(0 34px,4% 18px,9% 30px,15% 12px,21% 26px,28% 8px,35% 24px,41% 14px,48% 28px,55% 6px,62% 22px,68% 12px,75% 30px,82% 10px,88% 24px,94% 8px,100% 22px,100% 100%,0 100%)';

export function Footer() {
    const columns = [
        { title: 'Popular tools', links: POPULAR.map((tool) => ({ label: tool.title, href: tool.href })) },
        { title: 'Categories', links: CATEGORIES.map((category) => ({ label: category.name, href: `/tools#${category.id}` })) },
        { title: 'Xenkio', links: [{ label: 'All tools', href: '/tools' }, { label: 'How it works', href: '/how-it-works' }, { label: 'Source code', href: REPO_URL }, { label: 'Self-host it', href: `${REPO_URL}#self-host-it` }] },
    ];

    return (
        <footer className="mt-auto bg-ai text-primary-100" style={{ clipPath: TORN }}>
            <ScrollReveal className="mx-auto flex max-w-[74rem] flex-col gap-12 px-4 pb-10 pt-24 sm:px-8">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <p data-reveal="" className="text-balance text-3xl font-semibold leading-tight tracking-tight text-white sm:text-[2.75rem]">
                        Nothing to upload,<br />nothing to sign up for
                    </p>
                    <p data-reveal="" className="max-w-md text-[1.0625rem] leading-relaxed">
                        File tools run in this tab. The few tools that need a network service say so on their page.
                    </p>
                </div>
                <div className="grid gap-8 border-t border-dashed border-primary-100/35 pt-10 sm:grid-cols-3">
                    {columns.map((column) => (
                        <nav key={column.title} data-reveal="" aria-label={column.title}>
                            <h2 className="mb-3 text-sm font-semibold text-white">{column.title}</h2>
                            <ul>
                                {column.links.map((link) => (
                                    <li key={link.href}>
                                        <Link href={link.href} className="inline-block py-1.5 text-[0.9375rem] transition-colors hover:text-white">
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}
                </div>
                <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                    <XenkioLogo className="size-5 text-primary-300" />
                    © {new Date().getFullYear()} Xenkio. Open source under AGPL-3.0,
                    <a href={REPO_URL} className="underline decoration-primary-300/60 underline-offset-4 transition-colors hover:text-white">star it on GitHub</a>
                </p>
            </ScrollReveal>
        </footer>
    );
}
