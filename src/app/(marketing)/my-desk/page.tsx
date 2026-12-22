import type { Metadata } from 'next';
import Link from 'next/link';
import { InfoPage } from '@/components/layout/info-page';
import { MyTools } from '@/components/my-desk/my-tools';
import { DownloadManager } from '@/components/tools/download-manager';

export const metadata: Metadata = {
    title: 'My desk',
    description: 'Your saved and recent Xenkio tools, and the models you download. Kept in this browser only.',
    // Personal to each browser, so there is nothing for a search engine to show.
    robots: { index: false },
};

export default function MyDeskPage() {
    return (
        <InfoPage title="My desk" intro="The tools you keep, in this browser only">
            <MyTools />
            <DownloadManager />
            <p>
                <Link href="/local-data" className="link-action">
                    Export or delete everything Xenkio keeps here
                </Link>
            </p>
        </InfoPage>
    );
}
