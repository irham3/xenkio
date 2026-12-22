import { Metadata } from 'next';
import ZipExtractorClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Free Zip Extractor Online',
    description:
        'Instantly extract and unzip files from ZIP archives online. Private and fast. Works entirely in your browser.',
    keywords: ['zip extractor', 'unzip files online', 'extract zip', 'online zip opener', 'free zip extractor'],
};

export default function ZipExtractorPage() {
    return (
        <ToolPage
            slug="zip-extractor"
            name={'Zip Extractor Online'}
            category="UtilitiesApplication"
            description={
                'Extract ZIP archives in your browser. List contents, download individual files, or download them all. Free browser-based utility.'
            }
            features={[
                'Online ZIP extraction',
                'Individual file download',
                'Search within archive',
                'Privacy-focused local execution',
            ]}
            tool={<ZipExtractorClient />}
        >
            <GuideSection title="Limits">
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        Only standard ZIP files can be opened. Very large archives depend on the memory of your device.
                    </li>
                    <li>Password-protected archives are not supported.</li>
                    <li>Files with unsupported compression cannot be extracted.</li>
                </ul>
            </GuideSection>
            <GuideSection title="Downloading">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Folders are not recreated; each file downloads separately.</li>
                    <li>
                        For more than 20 files you are asked to confirm, and your browser may ask you to allow multiple
                        downloads.
                    </li>
                    <li>Closing or reloading the page clears the opened archive.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
