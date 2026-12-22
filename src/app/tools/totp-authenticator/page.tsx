import { Metadata } from 'next';
import { TotpAuthenticatorClient } from './client';
import { GuideSection } from '@/components/tools/tool-guide';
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
            <GuideSection title="How codes work">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        Codes are computed from the secret key and your device clock, so a wrong clock gives wrong
                        codes.
                    </li>
                    <li>Time-based codes (RFC 6238) work with SHA1, SHA256 or SHA512.</li>
                    <li>Counter-based codes and Google Authenticator transfer codes are not supported.</li>
                </ul>
            </GuideSection>
            <GuideSection title="Keeping secrets safe">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        Secret keys are saved unencrypted in this browser&apos;s localStorage, so use only a device you
                        trust.
                    </li>
                    <li>Exported files hold your secret keys in plain text.</li>
                    <li>Clearing site data deletes your accounts.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
