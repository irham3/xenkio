import { Metadata } from 'next';
import { ChecksumChecker } from '@/features/checksum-checker/components/checksum-checker';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Checksum Checker: MD5, SHA-256 and CRC32',
    description:
        'Verify a file with MD5, SHA-1, SHA-256, SHA-512 and CRC32 checksums. Drop a file in and compare. It is processed in your browser and never uploaded.',
    keywords: [
        'checksum checker',
        'file checksum',
        'md5 checksum',
        'sha256 checksum',
        'sha512 checksum',
        'crc32 checker',
        'file integrity verification',
        'hash checker',
        'file hash',
    ],
};

export default function ChecksumCheckerPage() {
    return (
        <ToolPage
            slug="checksum-checker"
            name="Checksum Checker"
            category="UtilitiesApplication"
            description="Compute MD5, SHA-1, SHA-256, SHA-512, and CRC32 checksums for any file. Verify file integrity by comparing against a known hash."
            features={[
                'MD5, SHA-1, SHA-256, SHA-512, CRC32 support',
                'Drag & drop file upload',
                'Instant checksum computation',
                'Inline hash verification',
                '100% client-side — no file uploads',
            ]}
            tool={<ChecksumChecker />}
        >
            <GuideSection title="What a mismatch means">
                <ul className="list-disc space-y-2 pl-5">
                    <li>The file differs from the one the hash was published for, through corruption or tampering.</li>
                </ul>
            </GuideSection>
            <GuideSection title="Which algorithm to use">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">SHA-256</strong> is the usual choice for verifying
                        software downloads.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">MD5 and CRC32</strong> catch accidental corruption
                        but do not protect against tampering.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
