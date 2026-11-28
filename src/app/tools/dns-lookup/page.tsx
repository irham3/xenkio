import { Metadata } from 'next';
import { Fragment } from 'react';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import DnsLookupClient from './client';

const slug = 'dns-lookup';

export const metadata: Metadata = {
    title: 'DNS Lookup — Query DNS Records Online',
    description: 'Look up DNS records for any domain instantly. Query A, AAAA, MX, TXT, CNAME, NS, SOA, and PTR records using Cloudflare DNS-over-HTTPS.',
    keywords: [
        'dns lookup',
        'dns records',
        'dns checker',
        'dns query tool',
        'a record lookup',
        'mx record lookup',
        'txt record lookup',
        'cname lookup',
        'ns record lookup',
        'dns over https',
        'domain dns check',
    ],
    openGraph: {
        title: 'DNS Lookup | Xenkio',
        description: 'Instantly query DNS records (A, AAAA, MX, TXT, CNAME, NS, SOA, PTR) for any domain through Cloudflare DNS-over-HTTPS. Free.',
        type: 'website',
        images: [
            {
                url: '/og-image.jpg',
                width: 1200,
                height: 630,
                alt: 'Xenkio | Free Browser-Based Tools',
                type: 'image/jpeg',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'DNS Lookup — Query DNS Records Online',
        description: 'Instantly query DNS records for any domain. A, AAAA, MX, TXT, CNAME, NS, SOA, PTR through Cloudflare DNS-over-HTTPS.',
        images: ['/og-image.jpg'],
    },
};

export default function DnsLookupPage() {
    const tool = TOOLS.find(t => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'DNS Lookup',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Query A, AAAA, MX, TXT, CNAME, NS, SOA, and PTR records',
            'Real-time DNS lookup via Cloudflare DNS-over-HTTPS',
            'Display TTL (Time To Live) for each record',
            'One-click copy for any record value',
            'No installation or sign-up required',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            {/* Tool Section */}
            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <DnsLookupClient />
            </section>

            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold text-ink">Record types</h2>
                            <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-2 text-sm text-gray-600">
                                {[
                                    { type: 'A', desc: 'IPv4 address' },
                                    { type: 'AAAA', desc: 'IPv6 address' },
                                    { type: 'MX', desc: 'Mail servers' },
                                    { type: 'TXT', desc: 'Text data such as SPF, DKIM and domain verification' },
                                    { type: 'CNAME', desc: 'Alias to another domain name' },
                                    { type: 'NS', desc: 'Authoritative name servers' },
                                    { type: 'SOA', desc: 'Zone start of authority' },
                                    { type: 'PTR', desc: 'Hostname for an IP address (reverse lookup)' },
                                ].map(({ type, desc }) => (
                                    <Fragment key={type}>
                                        <dt className="font-semibold font-mono text-primary-800 text-xs">{type}</dt>
                                        <dd>{desc}</dd>
                                    </Fragment>
                                ))}
                            </dl>
                        </div>

                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold text-ink">Recent changes</h2>
                            <p className="text-sm text-gray-600 leading-relaxed">
                                Answers come from Cloudflare&apos;s resolver, so an updated record may not appear until
                                the cached TTL expires.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
