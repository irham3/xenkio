import { Metadata } from 'next';
import HashGeneratorClient from './client';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Hash Generator: MD5, SHA-256, Bcrypt, Argon2',
    description:
        'Generate secure hashes instantly. Supports MD5, SHA-1, SHA-256, SHA-512, Bcrypt, Argon2id, and RIPEMD-160. Includes salt support and verification.',
    keywords: [
        'hash generator',
        'md5 generator',
        'sha256 generator',
        'bcrypt generator',
        'argon2 generator',
        'online hasher',
        'hash verifier',
        'password hasher',
    ],
};

export default function HashGeneratorPage() {
    return (
        <ToolPage
            slug="hash-generator"
            name="Hash Generator"
            category="UtilitiesApplication"
            description="Generate secure hashes instantly. Supports MD5, SHA-1, SHA-256, SHA-512, Bcrypt, Argon2id, and RIPEMD-160."
            features={[
                'Support for multiple algorithms',
                'Salt support',
                'Client-side processing',
                'Instant verification',
            ]}
            tool={<HashGeneratorClient />}
        >
            {/* SEO Content */}
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] px-4 py-12 sm:px-8">
                    <div className="grid gap-8 text-sm leading-relaxed text-gray-600 lg:grid-cols-2">
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold text-ink">Password hashing</h2>
                            <ul className="list-disc space-y-2 pl-5">
                                <li>Use Argon2id for new password storage, or bcrypt where a system expects it.</li>
                                <li>Bcrypt reads only 72 bytes, so this tool rejects longer input.</li>
                            </ul>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-xl font-semibold text-ink">Digests and checksums</h2>
                            <ul className="list-disc space-y-2 pl-5">
                                <li>MD5 and SHA-1 have broken collision resistance, so avoid them for security.</li>
                                <li>
                                    A salt is added before the text; to verify a salted digest, type the salt first.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </ToolPage>
    );
}
