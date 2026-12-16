import { Metadata } from 'next';
import { ArchiveExtractor } from '@/features/archive-extractor/components/archive-extractor';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Open RAR, 7z and TAR Files Online | Archive Extractor',
    description:
        'Open RAR, 7z, TAR, tar.gz, tar.xz and ZIP archives in your browser. Take out one file or all of them as a ZIP. Nothing is uploaded.',
    keywords: ['rar extractor', 'open rar file online', 'extract 7z online', 'open tar.gz', 'archive extractor'],
    alternates: { canonical: '/tools/archive-extractor' },
};

export default function ArchiveExtractorPage() {
    return (
        <ToolPage
            slug="archive-extractor"
            name="Archive Extractor"
            category="UtilitiesApplication"
            description="Open RAR, 7z, TAR and ZIP archives and take out one file or all of them, without uploading."
            features={['RAR, 7z, TAR and ZIP', 'One file or all as a ZIP', 'Password-protected ZIP', 'No upload']}
            tool={<ArchiveExtractor />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">Limits</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>Archives up to 1 GB that unpack to no more than 1 GB and hold up to 10,000 entries.</li>
                        <li>Password-protected ZIP files open. Encrypted RAR and 7z files cannot be read.</li>
                        <li>
                            A single compressed file that is not a tar archive, such as report.csv.gz, is not supported.
                        </li>
                        <li>Split archives in several parts are not supported.</li>
                        <li>
                            Links inside an archive are left out. This tool only unpacks; it never creates archives.
                        </li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
