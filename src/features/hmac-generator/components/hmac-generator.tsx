'use client';

import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { isDigestAlgorithm } from '../../hash-generator/lib/digests';
import { useHmacGenerator } from '../hooks/use-hmac-generator';
import { type HmacAlgorithm, KEY_ENCODINGS, matchesSignature, OUTPUT_FORMATS } from '../lib/hmac-utils';

const ALGORITHMS: { value: HmacAlgorithm; label: string }[] = [
    { value: 'MD5', label: 'MD5 (128-bit)' },
    { value: 'SHA1', label: 'SHA-1 (160-bit)' },
    { value: 'SHA224', label: 'SHA-224' },
    { value: 'SHA256', label: 'SHA-256' },
    { value: 'SHA384', label: 'SHA-384' },
    { value: 'SHA512', label: 'SHA-512' },
    { value: 'SHA3_256', label: 'SHA3-256' },
    { value: 'RIPEMD160', label: 'RIPEMD-160' },
];

const FORMAT_OPTIONS = OUTPUT_FORMATS.map((value) => ({ value, label: value }));
const ENCODING_OPTIONS = KEY_ENCODINGS.map((value) => ({ value, label: value }));

export function HmacGenerator() {
    const {
        message,
        setMessage,
        secret,
        setSecret,
        algorithm,
        setAlgorithm,
        format,
        setFormat,
        keyEncoding,
        setKeyEncoding,
        expected,
        setExpected,
        isSecretVisible,
        toggleSecretVisibility,
        result,
    } = useHmacGenerator();

    const isMatch = expected.trim() && result.signature ? matchesSignature(result.signature, expected, format) : null;
    const algorithmLabel = ALGORITHMS.find((entry) => entry.value === algorithm)?.label;

    return (
        <Spread
            toolbar={
                <>
                    <label className="flex min-h-11 items-center gap-2 text-ink">
                        Algorithm
                        <select
                            value={algorithm}
                            onChange={(event) => {
                                if (isDigestAlgorithm(event.target.value)) setAlgorithm(event.target.value);
                            }}
                            className="field w-auto"
                        >
                            {ALGORITHMS.map((entry) => (
                                <option key={entry.value} value={entry.value}>
                                    {entry.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <div className="flex flex-wrap items-center gap-x-3">
                        <span aria-hidden="true" className="text-ink">
                            Signature format
                        </span>
                        <Choices
                            legend="Signature format"
                            name="hmac-format"
                            value={format}
                            options={FORMAT_OPTIONS}
                            onChange={setFormat}
                        />
                    </div>
                </>
            }
        >
            <Leaf title="Message" htmlFor="hmac-message">
                <textarea
                    id="hmac-message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="The message to sign"
                    spellCheck={false}
                    className="ruled min-h-40!"
                />
                <div className="flex flex-col gap-1">
                    <label htmlFor="hmac-secret" className="font-medium text-ink">
                        Secret key
                    </label>
                    <div className="flex items-center gap-3">
                        <input
                            id="hmac-secret"
                            type={isSecretVisible ? 'text' : 'password'}
                            value={secret}
                            onChange={(event) => setSecret(event.target.value)}
                            placeholder="Your secret key"
                            autoComplete="off"
                            spellCheck={false}
                            className="field min-w-0 flex-1 font-mono"
                        />
                        <button
                            type="button"
                            onClick={toggleSecretVisibility}
                            aria-label={isSecretVisible ? 'Hide secret key' : 'Show secret key'}
                            className="link-action"
                        >
                            {isSecretVisible ? 'Hide' : 'Show'}
                        </button>
                    </div>
                </div>
                <Choices
                    legend="Key is encoded as"
                    showLegend
                    name="hmac-encoding"
                    value={keyEncoding}
                    options={ENCODING_OPTIONS}
                    onChange={setKeyEncoding}
                />
            </Leaf>
            <Leaf
                title="Signature"
                actions={result.signature && <CopyButton value={result.signature} variant="default" />}
            >
                {result.error ? (
                    <ErrorSlip>{result.error}</ErrorSlip>
                ) : (
                    <div className="space-y-2 pt-8">
                        <output
                            aria-label="Calculated signature"
                            className="block min-h-12 border-b-2 border-ink pb-1 font-mono text-xl break-all text-ink"
                        >
                            {result.signature}
                        </output>
                        <p className="text-gray-600">
                            {result.signature
                                ? `HMAC ${algorithmLabel}, ${format}`
                                : 'Type a message and a key to sign it'}
                        </p>
                    </div>
                )}
                <label className="mt-6 flex flex-col gap-1 font-medium text-ink">
                    Expected signature (optional)
                    <input
                        id="expected-signature"
                        value={expected}
                        onChange={(event) => setExpected(event.target.value)}
                        placeholder="Paste a signature to compare"
                        spellCheck={false}
                        className="field w-full font-mono"
                    />
                </label>
                {isMatch !== null && (
                    <p
                        role="status"
                        className={`-rotate-2 self-start border-4 border-double px-4 py-1 text-xl font-semibold ${
                            isMatch ? 'border-success-600 text-success-700' : 'border-error-600 text-error-600'
                        }`}
                    >
                        {isMatch ? 'Signatures match' : 'Signatures do not match'}
                    </p>
                )}
            </Leaf>
        </Spread>
    );
}
