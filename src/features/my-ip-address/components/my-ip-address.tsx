'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ErrorSlip } from '@/components/tools/spread';
import { useMyIp } from '../hooks/use-my-ip';
import { parseOrg, getCountryName, formatCoords } from '../lib/ip-utils';

export function MyIpAddress() {
    const { state, lookup } = useMyIp();
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!state.info) return;
        try {
            await navigator.clipboard.writeText(state.info.ip);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Could not copy to the clipboard');
        }
    };

    const { asn, isp } = parseOrg(state.info?.org);
    const country = getCountryName(state.info?.country);
    const coords = formatCoords(state.info?.loc);

    const location = [state.info?.city, state.info?.region, country].filter(Boolean).join(', ');

    const isLoading = state.status === 'loading';
    const isError = state.status === 'error';

    const info = state.status === 'success' ? state.info : null;
    const rows = info
        ? [
              { label: 'IPv4', value: state.ipv4 ?? 'Not detected' },
              { label: 'IPv6', value: state.ipv6 ?? 'Not detected' },
              {
                  label: 'Location',
                  value: location ? [location, info.postal].filter(Boolean).join(' · ') : 'Unknown',
              },
              ...(coords ? [{ label: 'Coordinates', value: coords }] : []),
              { label: 'ISP / organization', value: [isp || info.org || 'Unknown', asn].filter(Boolean).join(' · ') },
              { label: 'Hostname', value: info.hostname || 'Unknown' },
              { label: 'Timezone', value: info.timezone || 'Unknown' },
          ]
        : [];

    return (
        <div className="space-y-7">
            {/* A name badge, the kind that says hello. */}
            <div className="theme-fixed max-w-2xl -rotate-1 overflow-hidden rounded-3xl bg-white text-[#0a1a2a] shadow-lg">
                <div className="bg-[#b4432f] px-6 py-4 text-center text-white">
                    <p className="text-3xl font-bold">Hello</p>
                    <p className="text-lg">my public IP address is</p>
                </div>
                <div aria-live="polite" className="flex min-h-32 items-center justify-center px-4 py-5 text-center">
                    {info ? (
                        <p className="font-mono text-3xl font-semibold break-all select-all sm:text-5xl">{info.ip}</p>
                    ) : (
                        <p className="font-mono text-3xl font-semibold text-[#4b5563] sm:text-5xl">
                            {isLoading ? 'Asking…' : '?.?.?.?'}
                        </p>
                    )}
                </div>
                <div className="h-3 bg-[#b4432f]" />
            </div>

            {state.status === 'idle' && (
                <div className="space-y-3">
                    <p className="max-w-2xl text-pretty text-gray-600">
                        Your browser will contact <strong className="text-ink">ipinfo.io</strong> (backup:{' '}
                        <strong className="text-ink">ipwho.is</strong>),{' '}
                        <strong className="text-ink">api.ipify.org</strong> and{' '}
                        <strong className="text-ink">api6.ipify.org</strong>. Each of them sees your IP address and
                        basic browser details.
                    </p>
                    <button type="button" onClick={lookup} className="btn-primary">
                        Show my IP address
                    </button>
                </div>
            )}

            {isError && (
                <div className="space-y-3">
                    <ErrorSlip>Could not detect your IP address. {state.error}</ErrorSlip>
                    <button type="button" onClick={lookup} className="btn-secondary">
                        Try again
                    </button>
                </div>
            )}

            {info && (
                <div className="max-w-2xl space-y-5">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <button type="button" onClick={handleCopy} className="btn-primary">
                            {copied ? 'Copied' : 'Copy IP'}
                        </button>
                        <button type="button" onClick={lookup} className="link-action">
                            Refresh
                        </button>
                    </div>
                    <dl className="divide-y divide-dashed divide-gray-300">
                        {rows.map((row) => (
                            <div key={row.label} className="grid gap-x-4 py-2.5 sm:grid-cols-[12rem_1fr]">
                                <dt className="text-gray-600">{row.label}</dt>
                                <dd className="font-medium break-all text-ink">{row.value}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className="text-[0.9375rem] text-pretty text-gray-600">
                        Details from{' '}
                        <a
                            href={`https://${info.source}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline"
                        >
                            {info.source}
                        </a>
                        . Location is an estimate based on your IP address and can be wrong, especially behind a VPN or
                        mobile network.
                    </p>
                </div>
            )}
        </div>
    );
}
