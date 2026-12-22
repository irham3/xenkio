import { numberToIpv4 } from '../lib/ipv4-subnet-utils';

interface BitBarProps {
    address: number;
    prefix: number;
}

/** The 32 bits of the address, cut where the network part ends and the host part begins. */
export function BitBar({ address, prefix }: BitBarProps) {
    const bits = address.toString(2).padStart(32, '0');
    const octets = numberToIpv4(address).split('.');

    return (
        <figure className="mt-8">
            <div aria-hidden="true" className="theme-fixed grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-4">
                {octets.map((octet, o) => (
                    <div key={o} className="text-center text-[#0a1a2a]">
                        <div className="flex border-2 border-[#0a1a2a] font-mono">
                            {Array.from(bits.slice(o * 8, o * 8 + 8), (bit, i) => {
                                const at = o * 8 + i;
                                return (
                                    <span
                                        key={at}
                                        className={`flex h-10 flex-1 items-center justify-center ${at < prefix ? 'bg-[#f7a35c] font-semibold' : 'bg-[#fffdf6]'} ${at === prefix ? 'border-l-4 border-[#0a1a2a]' : ''}`}
                                    >
                                        {bit}
                                    </span>
                                );
                            })}
                        </div>
                        <span className="mt-1 inline-block bg-[#fffdf6] px-2 font-mono">{octet}</span>
                    </div>
                ))}
            </div>
            <figcaption className="mt-2 text-gray-600">
                Orange: {prefix} network bits. White: {32 - prefix} host bits
            </figcaption>
        </figure>
    );
}
