'use client';

import { useState } from 'react';
import { Copy, Check, ArrowsClockwise, MapPin, Globe, Clock, Buildings, ShareNetwork, Warning } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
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

    const location = [state.info?.city, state.info?.region, country]
        .filter(Boolean)
        .join(', ');

    const isLoading = state.status === 'loading';
    const isError = state.status === 'error';

    return (
        <div className="space-y-6">
            {/* Main IP Display Card */}
            <div className="panel overflow-hidden">
                <div className="p-6 md:p-8">
                    <div className="flex flex-col items-center text-center space-y-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
                            <ShareNetwork className="w-4 h-4 text-primary"  weight="duotone"/>
                            Your public IP address
                        </div>

                        {state.status === 'idle' ? (
                            <div className="flex flex-col items-center gap-4 py-4">
                                <p className="text-sm text-gray-600 max-w-lg">
                                    Your browser will contact <strong>ipinfo.io</strong> (backup: <strong>ipwho.is</strong>),{' '}
                                    <strong>api.ipify.org</strong> and <strong>api6.ipify.org</strong>. Each of them sees
                                    your IP address and basic browser details.
                                </p>
                                <Button onClick={lookup} className="gap-2 bg-ink hover:bg-primary-900 text-white">
                                    <Globe className="w-4 h-4"  weight="duotone"/>
                                    Show my IP address
                                </Button>
                            </div>
                        ) : isLoading ? (
                            <div className="space-y-3 w-full max-w-md">
                                <div className="h-12 bg-gray-100 rounded-xl animate-pulse" />
                                <div className="h-5 bg-gray-100 rounded-lg animate-pulse w-3/4 mx-auto" />
                            </div>
                        ) : isError ? (
                            <div role="alert" className="flex flex-col items-center gap-3 py-4 text-gray-600">
                                <Warning className="w-10 h-10 text-error-400"  weight="duotone"/>
                                <p className="text-sm font-medium text-error-600">Could not detect your IP address</p>
                                <p className="text-xs text-gray-600 max-w-sm">{state.error}</p>
                                <Button
                                    onClick={lookup}
                                    variant="outline"
                                    className="gap-2 mt-2 border-gray-200 hover:bg-gray-50"
                                >
                                    <ArrowsClockwise className="w-3.5 h-3.5"  weight="duotone"/>
                                    Try again
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className="relative group">
                                    <p className="text-2xl sm:text-4xl md:text-5xl font-semibold font-mono tracking-tight text-ink select-all break-all">
                                        {state.info?.ip}
                                    </p>
                                </div>

                                {location && (
                                    <p className="text-sm text-gray-600 flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0"  weight="duotone"/>
                                        {location}
                                    </p>
                                )}

                                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-left text-sm">
                                    <dt className="font-semibold text-gray-600">IPv4</dt>
                                    <dd className="font-mono text-ink break-all">{state.ipv4 ?? 'Not detected'}</dd>
                                    <dt className="font-semibold text-gray-600">IPv6</dt>
                                    <dd className="font-mono text-ink break-all">{state.ipv6 ?? 'Not detected'}</dd>
                                </dl>

                                <div className="flex gap-3 pt-2">
                                    <Button
                                        onClick={handleCopy}
                                        className={cn(
                                            'gap-2 transition-colors',
                                            copied
                                                ? 'bg-success-500 hover:bg-success-600 text-white border-success-500'
                                                : 'bg-ink hover:bg-primary-900 text-white'
                                        )}
                                    >
                                        {copied ? (
                                            <>
                                                <Check className="w-4 h-4"  weight="duotone"/>
                                                Copied!
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-4 h-4"  weight="duotone"/>
                                                Copy IP
                                            </>
                                        )}
                                    </Button>

                                    <Button
                                        onClick={lookup}
                                        variant="outline"
                                        className="gap-2 border-gray-200 hover:bg-gray-50"
                                    >
                                        <ArrowsClockwise className="w-4 h-4"  weight="duotone"/>
                                        Refresh
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Detail Cards */}
            {state.status === 'success' && state.info && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Location */}
                    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                            <MapPin className="w-3.5 h-3.5 text-primary"  weight="duotone"/>
                            Location
                        </div>
                        <p className="font-semibold text-ink text-sm leading-snug">
                            {state.info.city || '—'}
                            {state.info.region && `, ${state.info.region}`}
                        </p>
                        {country && (
                            <p className="text-sm text-gray-600">
                                {country}
                                {state.info.postal && ` · ${state.info.postal}`}
                            </p>
                        )}
                        {coords && (
                            <p className="text-xs text-gray-600 font-mono">{coords}</p>
                        )}
                    </div>

                    {/* ISP / Organization */}
                    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                            <Buildings className="w-3.5 h-3.5 text-primary"  weight="duotone"/>
                            ISP / organization
                        </div>
                        <p className="font-semibold text-ink text-sm leading-snug">
                            {isp || state.info.org || '—'}
                        </p>
                        {asn && (
                            <p className="text-xs text-gray-600 font-mono">{asn}</p>
                        )}
                    </div>

                    {/* Hostname */}
                    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                            <Globe className="w-3.5 h-3.5 text-primary"  weight="duotone"/>
                            Hostname
                        </div>
                        <p className="font-semibold text-ink text-sm leading-snug break-all">
                            {state.info.hostname || '—'}
                        </p>
                    </div>

                    {/* Timezone */}
                    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                            <Clock className="w-3.5 h-3.5 text-primary"  weight="duotone"/>
                            Timezone
                        </div>
                        <p className="font-semibold text-ink text-sm leading-snug">
                            {state.info.timezone || '—'}
                        </p>
                    </div>
                </div>
            )}

            {state.status === 'success' && state.info && (
                <p className="text-xs text-gray-600 text-center">
                    Details from{' '}
                    <a href={`https://${state.info.source}`} target="_blank" rel="noopener noreferrer" className="underline">
                        {state.info.source}
                    </a>
                    . Location is an estimate based on your IP address and can be wrong, especially behind a VPN or mobile network.
                </p>
            )}

            {/* Skeleton Grid when loading */}
            {isLoading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
                            <div className="h-3 bg-gray-100 rounded animate-pulse w-2/3" />
                            <div className="h-5 bg-gray-100 rounded animate-pulse" />
                            <div className="h-3 bg-gray-100 rounded animate-pulse w-4/5" />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
