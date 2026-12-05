import { Metadata } from 'next';
import { TotpAuthenticatorClient } from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: '2FA TOTP Authenticator',
    description:
        'Generate TOTP 2FA codes from your secret keys or QR codes. Supports SHA1, SHA256, SHA512 algorithms. 100% client-side.',
    keywords: [
        'totp',
        '2fa',
        'two-factor authentication',
        'authenticator',
        'otp',
        'time-based one-time password',
        'google authenticator',
    ],
};

export default function TotpAuthenticatorPage() {
    return (
        <ToolPage
            slug="totp-authenticator"
            name="2FA TOTP Authenticator"
            category="SecurityApplication"
            description="Generate and manage TOTP 2FA codes from secret keys or QR codes. Supports SHA1/SHA256/SHA512 and 6 to 8 digit codes. All processing is done locally."
            features={[
                'TOTP Code Generation',
                'QR Code Scanning',
                'Multiple Accounts',
                'SHA1 / SHA256 / SHA512 Support',
                '6 to 8 Digit Codes',
                'Export & Import Accounts',
                'Secure Client-Side Only',
            ]}
            tool={<TotpAuthenticatorClient />}
        >
            {/* SEO Content */}
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 pt-4 sm:px-8">
                    <div className="grid gap-10 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How codes work</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    Codes are computed from the secret key and your device clock, so a wrong clock gives
                                    wrong codes.
                                </li>
                                <li>Time-based codes (RFC 6238) work with SHA1, SHA256 or SHA512.</li>
                                <li>Counter-based codes and Google Authenticator transfer codes are not supported.</li>
                            </ul>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Keeping secrets safe</h2>
                            <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                                <li>
                                    Secret keys are saved unencrypted in this browser&apos;s localStorage, so use only a
                                    device you trust.
                                </li>
                                <li>Exported files hold your secret keys in plain text.</li>
                                <li>Clearing site data deletes your accounts.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
