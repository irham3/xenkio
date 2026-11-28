import { Metadata } from 'next';
import { TotpAuthenticatorClient } from './client';
import { ShieldCheck, Clock, QrCode } from '@phosphor-icons/react/dist/ssr';

export const metadata: Metadata = {
    title: '2FA TOTP Authenticator',
    description: 'Generate TOTP 2FA codes from your secret keys or QR codes. Supports SHA1, SHA256, SHA512 algorithms. 100% client-side.',
    keywords: ['totp', '2fa', 'two-factor authentication', 'authenticator', 'otp', 'time-based one-time password', 'google authenticator'],
    openGraph: {
        title: '2FA TOTP Authenticator | Free Online Tool',
        description: 'Generate TOTP 2FA codes securely in your browser. No server, no tracking.',
        type: 'website',
        images: [
            {
                url: '/og-image.jpg',
                width: 1200,
                height: 630,
                alt: '2FA TOTP Authenticator',
                type: 'image/jpeg',
            },
        ],
    },
};

export default function TotpAuthenticatorPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: '2FA TOTP Authenticator',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description:
            'Generate and manage TOTP 2FA codes from secret keys or QR codes. Supports SHA1/SHA256/SHA512 and 6 to 8 digit codes. All processing is done locally.',
        featureList: [
            'TOTP Code Generation',
            'QR Code Scanning',
            'Multiple Accounts',
            'SHA1 / SHA256 / SHA512 Support',
            '6 to 8 Digit Codes',
            'Export & Import Accounts',
            'Secure Client-Side Only',
        ],
    };

    return (
        <div>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <section className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <TotpAuthenticatorClient />
            </section>

            <section className="border-t border-gray-200 py-12">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                    <div className="space-y-16">
                        <div className="grid md:grid-cols-3 gap-8 text-center">
                            <div className="p-6 space-y-4 panel">
                                <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto">
                                    <ShieldCheck className="w-6 h-6 text-primary-600" />
                                </div>
                                <h3 className="font-semibold text-ink">Stored on this device</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    Your secret keys are never sent to a server. They are saved unencrypted in this browser&apos;s localStorage, so use it only on a device you trust.
                                </p>
                            </div>
                            <div className="p-6 space-y-4 panel">
                                <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto">
                                    <Clock className="w-6 h-6 text-primary-600" />
                                </div>
                                <h3 className="font-semibold text-ink">Live Countdown</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    Each code shows a real-time countdown bar so you always know when it expires and the next code generates.
                                </p>
                            </div>
                            <div className="p-6 space-y-4 panel">
                                <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto">
                                    <QrCode className="w-6 h-6 text-primary-600" />
                                </div>
                                <h3 className="font-semibold text-ink">QR Code Support</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    Add accounts by uploading, dragging, or pasting the setup QR code image a service shows you. Google Authenticator transfer codes are not supported.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-8 max-w-4xl mx-auto">
                            <div className="space-y-4">
                                <h2 className="text-3xl font-semibold text-ink tracking-tight">
                                    How TOTP Works
                                </h2>
                                <p className="text-gray-600 leading-relaxed">
                                    Time-Based One-Time Passwords (TOTP) are generated using a shared secret key and the current time. Every 30 seconds, a new 6 to 8 digit code is produced using HMAC-SHA1 (or SHA256/SHA512). The server and your authenticator independently compute the same code, so no network communication is needed to verify it.
                                </p>
                            </div>

                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h3 className="text-xl font-semibold text-ink">Supported Standards</h3>
                                    <ul className="space-y-3 text-gray-600 text-sm">
                                        <li className="flex gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 shrink-0" />
                                            <span><strong>RFC 6238:</strong> TOTP standard used by Google Authenticator, Authy, and all major apps.</span>
                                        </li>
                                        <li className="flex gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 shrink-0" />
                                            <span><strong>otpauth:// URI:</strong> Standard format for QR codes and export/import interoperability.</span>
                                        </li>
                                        <li className="flex gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 shrink-0" />
                                            <span><strong>Base32 secrets:</strong> The standard encoding for TOTP secret keys.</span>
                                        </li>
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-xl font-semibold text-ink">Algorithms Supported</h3>
                                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden text-sm">
                                        <div className="divide-y divide-gray-100 font-mono">
                                            <div className="p-3 text-gray-700 font-semibold">SHA1 (default — most compatible)</div>
                                            <div className="p-3 text-gray-700 font-semibold">SHA256 (more secure)</div>
                                            <div className="p-3 text-gray-700 font-semibold">SHA512 (highest security)</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
