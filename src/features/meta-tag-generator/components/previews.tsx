'use client';

import { useState } from 'react';
import Image from 'next/image';
import { DeviceMobile, Image as ImageIcon, Play } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { MetaTagConfig } from '../types';
import { resolveSocial, toAbsoluteUrl } from '../lib/meta-tag-utils';

function RemoteImage({ src, alt, isPlayer = false }: { src: string; alt: string; isPlayer?: boolean }) {
    const [failed, setFailed] = useState(false);
    const Placeholder = isPlayer ? Play : ImageIcon;

    if (!src || failed) {
        return (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-600">
                <Placeholder className="h-8 w-8" weight="bold" />
                {failed && <span className="px-2 text-center text-[0.9375rem]">Image could not be loaded</span>}
            </div>
        );
    }

    return (
        <Image
            src={src}
            alt={alt}
            fill
            unoptimized
            referrerPolicy="no-referrer"
            className="object-cover"
            onError={() => setFailed(true)}
        />
    );
}

function CardText({ domain, title, description }: { domain: string; title: string; description: string }) {
    return (
        <div className="p-3 min-w-0">
            <p className="text-[0.9375rem] text-gray-600 truncate">{domain}</p>
            <p className="mt-0.5 truncate font-semibold text-ink">{title}</p>
            <p className="mt-0.5 line-clamp-2 text-[0.9375rem] wrap-anywhere text-gray-600">{description}</p>
        </div>
    );
}

function TwitterPreview({ config, domain }: { config: MetaTagConfig; domain: string }) {
    const social = resolveSocial(config);
    const title = social.twitterTitle || 'Page title';
    const description = social.twitterDescription || 'Page description appears here';

    if (config.twitterCard === 'app') {
        return (
            <div className="theme-fixed flex items-center gap-3 bg-white p-3 shadow-[0_6px_16px_var(--color-shade)]">
                <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                    <DeviceMobile className="h-7 w-7 text-gray-600" weight="bold" />
                </div>
                <CardText domain="App card" title={config.appNameIphone.trim() || title} description={description} />
            </div>
        );
    }

    const isSummary = config.twitterCard === 'summary';

    return (
        <div
            className={cn(
                'theme-fixed overflow-hidden bg-white shadow-[0_6px_16px_var(--color-shade)]',
                isSummary && 'flex items-center',
            )}
        >
            <div
                className={cn('relative bg-gray-100 shrink-0', isSummary ? 'w-28 self-stretch min-h-28' : 'aspect-2/1')}
            >
                <RemoteImage
                    key={social.twitterImage}
                    src={social.twitterImage}
                    alt={social.twitterImageAlt || 'Card image preview'}
                    isPlayer={config.twitterCard === 'player'}
                />
            </div>
            <CardText domain={domain} title={title} description={description} />
        </div>
    );
}

export function Previews({ config }: { config: MetaTagConfig }) {
    const social = resolveSocial(config);
    const pageUrl = social.ogUrl || toAbsoluteUrl(config.canonical);
    const domain = pageUrl ? new URL(pageUrl).hostname : 'example.com';
    const headingClass = 'mb-2 text-ink';

    return (
        <div className="space-y-5">
            <div>
                <h3 className={headingClass}>Google Search preview</h3>
                <div className="theme-fixed bg-white p-4 shadow-[0_6px_16px_var(--color-shade)]">
                    <p className="text-blue-700 text-lg font-medium leading-snug truncate">
                        {config.title || 'Page title'}
                    </p>
                    <p className="mt-1 truncate font-mono text-[0.9375rem] text-success-700">
                        {toAbsoluteUrl(config.canonical) || 'https://example.com/page'}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[0.9375rem] leading-relaxed wrap-anywhere text-gray-600">
                        {config.description || 'Page description appears here'}
                    </p>
                </div>
            </div>

            <div>
                <h3 className={headingClass}>Facebook / LinkedIn preview</h3>
                <div className="theme-fixed overflow-hidden bg-white shadow-[0_6px_16px_var(--color-shade)]">
                    <div className="relative aspect-[1.91/1] bg-gray-100">
                        <RemoteImage
                            key={social.ogImage}
                            src={social.ogImage}
                            alt={social.ogImageAlt || 'Open Graph image preview'}
                        />
                    </div>
                    <CardText
                        domain={domain}
                        title={social.ogTitle || 'Page title'}
                        description={social.ogDescription || 'Page description appears here'}
                    />
                </div>
            </div>

            <div>
                <h3 className={headingClass}>X (Twitter) preview</h3>
                <TwitterPreview config={config} domain={domain} />
            </div>

            <p className="text-[0.9375rem] text-gray-600">
                Previews are approximate. Images load directly from the URL you enter
            </p>
        </div>
    );
}
