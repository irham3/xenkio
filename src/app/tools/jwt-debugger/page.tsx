import { Metadata } from 'next';
import { JwtDebuggerClient } from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'JWT Debugger: Decode, Verify and Sign Tokens',
    description:
        'A professional tool to decode, verify, and sign JSON Web Tokens (JWT). Supports HS256 algorithm and signature verification. 100% client-side.',
    keywords: ['jwt debugger', 'jwt verifier', 'jwt sign', 'decode jwt', 'json web token', 'hs256'],
};

export default function JwtDebuggerPage() {
    return (
        <ToolPage
            slug="jwt-debugger"
            name="JWT Debugger"
            category="DeveloperApplication"
            description="Professional tool to encode (sign), decode, and verify JSON Web Tokens. Verifies signatures with a shared secret, public key or JWK."
            features={[
                'JWT Signature Verification',
                'JWT Encoding/Signing',
                'JWT Decoding',
                'HS, RS, PS, ES and EdDSA algorithms',
                'Formatted JSON Output',
                'Secure Client-Side Processing',
            ]}
            tool={<JwtDebuggerClient />}
        >
            <GuideSection title="How verification works">
                <p>
                    The signature covers the header and payload, so changing either one makes verification fail.
                    Decoding alone does not verify a token.
                </p>
            </GuideSection>
            <GuideSection title="Keys and secrets">
                <ul className="list-disc space-y-2 pl-5">
                    <li>HS algorithms use a shared secret.</li>
                    <li>RS, PS, ES and EdDSA verify with a PEM public key, certificate or JWK.</li>
                    <li>Signing needs a PKCS#8 PEM private key or a private JWK.</li>
                    <li>The payload is only encoded, not encrypted, so never put secrets in it.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
