import { Metadata } from 'next';
import { ChmodCalculator } from '@/features/chmod-calculator/components/chmod-calculator';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Chmod Calculator for Unix File Permissions',
    description:
        'Convert Unix file permissions between octal and symbolic notation, including setuid, setgid and sticky bits, and copy the chmod command.',
    keywords: [
        'chmod calculator',
        'unix permissions',
        'file permissions',
        'octal permissions',
        'symbolic permissions',
        'linux chmod',
        'chmod 755',
        'chmod 644',
        'sticky bit',
        'setuid setgid',
        'linux file permissions',
        'chmod online',
    ],
};

export default function ChmodCalculatorPage() {
    return (
        <ToolPage
            slug="chmod-calculator"
            name="Chmod Calculator"
            category="UtilitiesApplication"
            description="Calculate Unix file permissions interactively. Convert between octal, symbolic, and numeric chmod values."
            features={[
                'Interactive permission toggles',
                'Octal input',
                'Symbolic output (ls -la format)',
                'Special bits: sticky, setuid, setgid',
                'Common presets',
                'One-click copy',
            ]}
            tool={<ChmodCalculator />}
            toolClassName="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8"
        >
            <GuideSection title="Special bits">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">Sticky</strong> stops users deleting files they do
                        not own in shared directories such as{' '}
                        <code className="rounded bg-gray-100 px-1 font-mono text-xs">/tmp</code>.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">SetUID</strong> runs a program such as{' '}
                        <code className="rounded bg-gray-100 px-1 font-mono text-xs">passwd</code> with the privileges
                        of its owner.
                    </li>
                </ul>
            </GuideSection>
            <GuideSection title="Common choices">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold text-ink">644</strong> suits web and config files that only the
                        owner edits.
                    </li>
                    <li>
                        <strong className="font-semibold text-ink">600</strong> suits SSH private keys, which SSH
                        rejects if others can read them.
                    </li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
