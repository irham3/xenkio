import { GithubLogo } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { XenkioLogo } from '@/components/ui/xenkio-logo';
import { CATEGORIES } from '@/data/categories';
import { REPO_URL, SPONSOR_URL } from '@/data/site';
import { FeedbackDialog } from '@/features/feedback/components/feedback-dialog';
import { toolsBySlug } from '@/lib/tool-slug';

const POPULAR = toolsBySlug([
    'merge-pdf',
    'pdf-compressor',
    'background-remover',
    'image-compressor',
    'json-formatter',
    'password-generator',
]);
// Torn paper edge, matching the layers in the home hero.
const TORN =
    'polygon(0 34px,4% 18px,9% 30px,15% 12px,21% 26px,28% 8px,35% 24px,41% 14px,48% 28px,55% 6px,62% 22px,68% 12px,75% 30px,82% 10px,88% 24px,94% 8px,100% 22px,100% 100%,0 100%)';

export function Footer() {
    const columns = [
        { title: 'Popular tools', links: POPULAR.map((tool) => ({ label: tool.title, href: tool.href })) },
        {
            title: 'Categories',
            links: CATEGORIES.map((category) => ({ label: category.name, href: `/tools#${category.id}` })),
        },
        {
            title: 'Xenkio',
            links: [
                { label: 'All tools', href: '/tools' },
                { label: 'How it works', href: '/how-it-works' },
                { label: 'Your data', href: '/local-data' },
                { label: 'Self-host it', href: `${REPO_URL}#self-host-it` },
                { label: 'Support Xenkio', href: SPONSOR_URL },
            ],
        },
    ];

    return (
        <footer className="theme-fixed mt-auto bg-ai text-primary-100" style={{ clipPath: TORN }}>
            <ScrollReveal className="mx-auto flex max-w-[74rem] flex-col gap-12 px-4 pb-10 pt-24 sm:px-8">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <p
                        data-reveal=""
                        className="text-balance text-3xl font-semibold leading-tight tracking-tight text-white sm:text-[2.75rem]"
                    >
                        Nothing to upload,
                        <br />
                        nothing to sign up for
                    </p>
                    <div data-reveal="" className="flex max-w-md flex-col items-start gap-5">
                        <p className="text-[1.0625rem] leading-relaxed">
                            File tools run in this tab. The few tools that need a network service say so on their page.
                        </p>
                        <p className="text-[1.0625rem] leading-relaxed">
                            Xenkio is open source. If it helps you, give the repository a star
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <a
                                href={REPO_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex h-11 items-center gap-2 rounded-full bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-primary-100"
                            >
                                <GithubLogo aria-hidden="true" weight="fill" className="size-5" />
                                Star on GitHub
                            </a>
                            <a
                                href="https://www.producthunt.com/products/xenkio?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-xenkio"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Featured on Product Hunt"
                                className="inline-flex items-center"
                            >
                                <Image
                                    src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1341578&theme=dark"
                                    alt="Xenkio on Product Hunt"
                                    width={250}
                                    height={54}
                                    className="h-auto max-w-full"
                                    referrerPolicy="no-referrer"
                                />
                            </a>
                            <FeedbackDialog className="flex h-11 items-center gap-2 rounded-full border border-primary-100/50 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10" />
                        </div>
                    </div>
                </div>
                <div className="grid gap-8 border-t border-dashed border-primary-100/35 pt-10 sm:grid-cols-3">
                    {columns.map((column) => (
                        <nav key={column.title} data-reveal="" aria-label={column.title}>
                            <h2 className="mb-3 text-sm font-semibold text-white">{column.title}</h2>
                            <ul>
                                {column.links.map((link) => (
                                    <li key={link.href}>
                                        <Link
                                            href={link.href}
                                            className="inline-block py-1.5 text-[0.9375rem] transition-colors hover:text-white"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}
                </div>
                <p className="flex items-center gap-2.5 text-sm">
                    <XenkioLogo className="size-5 text-primary-300" />© {new Date().getFullYear()} Xenkio. Open source
                    under AGPL-3.0
                </p>
            </ScrollReveal>
        </footer>
    );
}
