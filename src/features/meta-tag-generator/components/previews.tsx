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
                <Placeholder className="h-8 w-8" weight="duotone" />
                {failed && <span className="text-xs px-2 text-center">Image could not be loaded</span>}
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
            <p className="text-xs text-gray-600 truncate">{domain}</p>
            <p className="text-sm font-semibold text-ink truncate mt-0.5">{title}</p>
            <p className="text-xs text-gray-600 mt-0.5 line-clamp-2 wrap-anywhere">{description}</p>
        </div>
    );
}

function TwitterPreview({ config, domain }: { config: MetaTagConfig; domain: string }) {
    const social = resolveSocial(config);
    const title = social.twitterTitle || 'Page title';
    const description = social.twitterDescription || 'Page description appears here';

    if (config.twitterCard === 'app') {
        return (
            <div className="rounded-xl border border-gray-200 overflow-hidden theme-fixed bg-white flex items-center gap-3 p-3">
                <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                    <DeviceMobile className="h-7 w-7 text-gray-600" weight="duotone" />
                </div>
                <CardText domain="App card" title={config.appNameIphone.trim() || title} description={description} />
            </div>
        );
    }

    const isSummary = config.twitterCard === 'summary';

    return (
        <div
            className={cn(
                'rounded-xl border border-gray-200 overflow-hidden theme-fixed bg-white',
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
    const headingClass = 'text-xs font-semibold text-gray-600 mb-3';

    return (
        <div className="panel p-6 md:p-8 space-y-6">
            <div>
                <h3 className={headingClass}>Google Search preview</h3>
                <div className="p-4 rounded-xl theme-fixed bg-white border border-gray-200">
                    <p className="text-blue-700 text-lg font-medium leading-snug truncate">
                        {config.title || 'Page title'}
                    </p>
                    <p className="text-success-700 text-xs font-mono mt-1 truncate">
                        {toAbsoluteUrl(config.canonical) || 'https://example.com/page'}
                    </p>
                    <p className="text-gray-600 text-sm mt-1 line-clamp-2 leading-relaxed wrap-anywhere">
                        {config.description || 'Page description appears here'}
                    </p>
                </div>
            </div>

            <div>
                <h3 className={headingClass}>Facebook / LinkedIn preview</h3>
                <div className="rounded-xl border border-gray-200 overflow-hidden theme-fixed bg-white">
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

            <p className="text-xs text-gray-600">
                Previews are approximate. Images load directly from the URL you enter.
            </p>
        </div>
    );
}
