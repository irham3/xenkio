import { Metadata } from 'next';
import { Fragment } from 'react';
import { DnsLookup } from '@/features/dns-lookup/components/dns-lookup';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'DNS Lookup — Query DNS Records Online',
    description:
        'Look up DNS records for any domain instantly. Query A, AAAA, MX, TXT, CNAME, NS, SOA, and PTR records using Cloudflare DNS-over-HTTPS.',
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
};

export default function DnsLookupPage() {
    return (
        <ToolPage
            slug="dns-lookup"
            name="DNS Lookup"
            category="DeveloperApplication"
            features={[
                'Query A, AAAA, MX, TXT, CNAME, NS, SOA, and PTR records',
                'Real-time DNS lookup via Cloudflare DNS-over-HTTPS',
                'Display TTL (Time To Live) for each record',
                'One-click copy for any record value',
                'No installation or sign-up required',
            ]}
            tool={<DnsLookup />}
        >
            {/* SEO Content */}
            <GuideSection title="Record types">
                <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-2">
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
            </GuideSection>
            <GuideSection title="Recent changes">
                <p>
                    Answers come from Cloudflare&apos;s resolver, so an updated record may not appear until the cached
                    TTL expires.
                </p>
            </GuideSection>
        </ToolPage>
    );
}
