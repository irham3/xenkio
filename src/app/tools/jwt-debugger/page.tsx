import { Metadata } from 'next';
import { JwtDebuggerClient } from './client';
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
            <section>
                <div className="mx-auto w-full max-w-[74rem] px-4 pb-12 sm:px-8">
                    <div className="grid gap-10 border-t border-gray-200 pt-12 lg:grid-cols-2">
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">How verification works</h2>
                            <p className="text-sm leading-relaxed text-gray-600">
                                The signature covers the header and payload, so changing either one makes verification
                                fail. Decoding alone does not verify a token.
                            </p>
                        </div>
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold tracking-tight text-ink">Keys and secrets</h2>
                            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
                                <li>HS algorithms use a shared secret.</li>
                                <li>RS, PS, ES and EdDSA verify with a PEM public key, certificate or JWK.</li>
                                <li>Signing needs a PKCS#8 PEM private key or a private JWK.</li>
                                <li>The payload is only encoded, not encrypted, so never put secrets in it.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
