'use client';

import { useCallback, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Blank, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import {
    calculateIpv4Subnet,
    formatAddressCount,
    parseCidrInput,
    parseIpv4,
    prefixToSubnetMask,
    SUBNET_PRESETS,
    subnetMaskToPrefix,
} from '../lib/ipv4-subnet-utils';
import type { Ipv4SubnetCalculation } from '../types';
import { Slider } from '@/components/ui/slider';
import { BitBar } from './bit-bar';
import { CopyValue } from './copy-value';

function SubnetReceipt({ result }: { result: Ipv4SubnetCalculation | null }) {
    if (!result) {
        return (
            <Receipt label="Network" value="?">
                <p>Enter a valid address to see the subnet</p>
            </Receipt>
        );
    }

    // RFC 3021: a /31 has two hosts and no broadcast; a /32 is a single host.
    const hasBroadcast = result.prefix < 31;
    const copy = (value: string) => <CopyValue value={value} />;

    return (
        <Receipt
            label="Network"
            value={<CopyValue value={result.cidr} />}
            rows={[
                { label: 'Usable hosts', value: formatAddressCount(result.usableHosts) },
                { label: 'Total addresses', value: formatAddressCount(result.totalAddresses) },
                { label: 'Network address', value: copy(result.networkAddress) },
                { label: 'Broadcast address', value: hasBroadcast ? copy(result.broadcastAddress) : 'None' },
                { label: 'First usable host', value: copy(result.firstHost) },
                { label: 'Last usable host', value: copy(result.lastHost) },
                { label: 'Subnet mask', value: copy(result.subnetMask) },
                { label: 'Wildcard mask', value: copy(result.wildcardMask) },
                { label: 'Network bits', value: `/${result.networkBits}` },
                { label: 'Host bits', value: result.hostBits },
                { label: 'Address type', value: result.addressType },
                { label: 'Class', value: result.ipClass },
            ]}
        >
            <p>{result.usableNote}</p>
            {!hasBroadcast && <p>No broadcast on a /{result.prefix}</p>}
        </Receipt>
    );
}

function BinaryLines({ result }: { result: Ipv4SubnetCalculation }) {
    const lines = [
        ['Input IP', result.binary.inputAddress],
        ['Network', result.binary.networkAddress],
        ['Subnet mask', result.binary.subnetMask],
        ['Wildcard', result.binary.wildcardMask],
        [result.prefix < 31 ? 'Broadcast' : 'Last address', result.binary.broadcastAddress],
    ];

    return (
        <section>
            <h2 className="text-xl font-semibold text-ink">Binary breakdown</h2>
            <dl>
                {lines.map(([label, value]) => (
                    <div key={label} className="flex flex-wrap items-center gap-x-4 border-b border-gray-200">
                        <dt className="w-32 text-gray-600">{label}</dt>
                        <dd className="min-w-0 flex-1 overflow-x-auto font-mono whitespace-nowrap text-ink">{value}</dd>
                        <dd>
                            <CopyButton value={value} label="Copy bits" variant="ghost" />
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

export function Ipv4SubnetCalculator() {
    const [addressInput, setAddressInput] = useState('192.168.1.10');
    const [prefix, setPrefix] = useState(24);
    const [maskInput, setMaskInput] = useState(prefixToSubnetMask(24));
    const [cidrInput, setCidrInput] = useState('192.168.1.10/24');
    const [cidrError, setCidrError] = useState(false);
    // Holds what is typed in the prefix box while it is not a usable number yet.
    const [prefixDraft, setPrefixDraft] = useState<string | null>(null);

    const result = useMemo(() => calculateIpv4Subnet(addressInput, prefix), [addressInput, prefix]);

    const addressError = addressInput.trim().length > 0 && parseIpv4(addressInput) === null;
    const maskError = maskInput.trim().length > 0 && subnetMaskToPrefix(maskInput) === null;

    const setPrefixAndMask = useCallback(
        (nextPrefix: number, address = addressInput) => {
            const normalized = Math.max(0, Math.min(32, Math.round(nextPrefix)));
            setPrefixDraft(null);
            setPrefix(normalized);
            setMaskInput(prefixToSubnetMask(normalized));
            setCidrInput(`${address}/${normalized}`);
        },
        [addressInput],
    );

    const handleAddressChange = useCallback(
        (value: string) => {
            setAddressInput(value);
            setCidrInput(`${value}/${prefix}`);
        },
        [prefix],
    );

    const handlePrefixInput = useCallback(
        (value: string) => {
            if (value === '') {
                setPrefixDraft(value);
                return;
            }

            setPrefixAndMask(Number(value));
        },
        [setPrefixAndMask],
    );

    const handleMaskChange = useCallback(
        (value: string) => {
            setMaskInput(value);
            const nextPrefix = subnetMaskToPrefix(value);

            if (nextPrefix !== null) {
                setPrefixDraft(null);
                setPrefix(nextPrefix);
                setCidrInput(`${addressInput}/${nextPrefix}`);
            }
        },
        [addressInput],
    );

    const applyCidr = useCallback(
        (value = cidrInput) => {
            const parsed = parseCidrInput(value);

            if (!parsed) {
                setCidrError(true);
                return;
            }

            setAddressInput(parsed.address);
            setPrefixDraft(null);
            setPrefix(parsed.prefix);
            setMaskInput(prefixToSubnetMask(parsed.prefix));
            setCidrInput(`${parsed.address}/${parsed.prefix}`);
            setCidrError(false);
        },
        [cidrInput],
    );

    const shown = addressError ? null : result;

    return (
        <div className="space-y-8">
            <Worksheet aside={<SubnetReceipt result={shown} />}>
                <Sentence>
                    Cut the network at{' '}
                    <Blank
                        id="ipv4-address"
                        aria-label="IPv4 address"
                        inputMode="text"
                        spellCheck={false}
                        aria-invalid={addressError}
                        value={addressInput}
                        onChange={handleAddressChange}
                        placeholder="192.168.1.10"
                    />{' '}
                    /{' '}
                    <Blank
                        id="cidr-prefix"
                        aria-label="CIDR prefix"
                        type="number"
                        min={0}
                        max={32}
                        className="w-[3.6em]!"
                        value={String(prefixDraft ?? prefix)}
                        onChange={handlePrefixInput}
                        onBlur={() => setPrefixDraft(null)}
                    />
                </Sentence>
                {addressError && (
                    <p role="alert" className="font-medium text-error-600">
                        Enter a valid IPv4 address from 0.0.0.0 to 255.255.255.255
                    </p>
                )}
                <Slider
                    min={0}
                    max={32}
                    value={[prefix]}
                    onValueChange={([v]) => setPrefixAndMask(v)}
                    aria-label="CIDR prefix slider"
                    className="mt-3"
                />
                <div aria-hidden="true" className="flex justify-between text-gray-600">
                    <span>/0</span>
                    <span>/8</span>
                    <span>/16</span>
                    <span>/24</span>
                    <span>/32</span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="subnet-mask" className="font-medium text-ink">
                            Subnet mask
                        </label>
                        <input
                            id="subnet-mask"
                            type="text"
                            spellCheck={false}
                            aria-invalid={maskError}
                            value={maskInput}
                            onChange={(event) => handleMaskChange(event.target.value)}
                            placeholder="255.255.255.0"
                            className="field mt-1 font-mono"
                        />
                        {maskError && (
                            <p role="alert" className="font-medium text-error-600">
                                Use a contiguous subnet mask such as 255.255.255.0
                            </p>
                        )}
                    </div>
                    <div>
                        <label htmlFor="cidr-shortcut" className="font-medium text-ink">
                            CIDR shortcut
                        </label>
                        <div className="mt-1 flex items-center gap-4">
                            <input
                                id="cidr-shortcut"
                                type="text"
                                spellCheck={false}
                                aria-invalid={cidrError}
                                value={cidrInput}
                                onChange={(event) => {
                                    setCidrInput(event.target.value);
                                    setCidrError(false);
                                }}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') applyCidr();
                                }}
                                placeholder="192.168.1.10/24"
                                className="field min-w-0 font-mono"
                            />
                            <button type="button" onClick={() => applyCidr()} className="btn-secondary">
                                Apply
                            </button>
                        </div>
                        {cidrError && (
                            <p role="alert" className="font-medium text-error-600">
                                Use CIDR format like 192.168.1.10/24
                            </p>
                        )}
                    </div>
                </div>

                {shown && <BitBar address={shown.inputAddressNumber} prefix={shown.prefix} />}
            </Worksheet>

            {shown && <BinaryLines result={shown} />}

            <section>
                <h2 className="text-xl font-semibold text-ink">Common subnets</h2>
                <ul className="grid gap-x-8 sm:grid-cols-2">
                    {SUBNET_PRESETS.map((preset) => (
                        <li key={preset.cidr} className="flex flex-wrap items-baseline gap-x-3">
                            <button
                                type="button"
                                onClick={() => applyCidr(preset.cidr)}
                                className="link-action font-mono"
                            >
                                {preset.cidr}
                            </button>
                            <span className="text-gray-600">{preset.description}</span>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
