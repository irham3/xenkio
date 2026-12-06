import { Metadata } from 'next';
import ZipExtractorClient from './client';
import { ToolJsonLd } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Free Zip Extractor Online',
    description:
        'Instantly extract and unzip files from ZIP archives online. Private and fast. Works entirely in your browser.',
    keywords: ['zip extractor', 'unzip files online', 'extract zip', 'online zip opener', 'free zip extractor'],
};

export default function ZipExtractorPage() {
    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <ToolJsonLd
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
            />
            <ZipExtractorClient />

            <div className="mt-12 grid gap-10 border-t border-gray-200 pt-8 lg:grid-cols-2">
                <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Limits</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                        <li>
                            Only standard ZIP files can be opened. Very large archives depend on the memory of your
                            device.
                        </li>
                        <li>Password-protected archives are not supported.</li>
                        <li>Files with unsupported compression cannot be extracted.</li>
                    </ul>
                </div>
                <div className="space-y-3">
                    <h2 className="text-xl font-semibold tracking-tight text-ink">Downloading</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-gray-600">
                        <li>Folders are not recreated; each file downloads separately.</li>
                        <li>
                            For more than 20 files you are asked to confirm, and your browser may ask you to allow
                            multiple downloads.
                        </li>
                        <li>Closing or reloading the page clears the opened archive.</li>
                    </ul>
                </div>
            </div>
        </div>
    );
}
