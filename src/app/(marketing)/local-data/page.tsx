import type { Metadata } from 'next';
import { InfoPage } from '@/components/layout/info-page';
import { Sheet } from '@/components/shared/sheet';
import { LocalDataManager } from '@/components/local-data/local-data-manager';

export const metadata: Metadata = {
    title: 'Your data on this device',
    description:
        'See what Xenkio saves in your browser, export it to a file, restore it on another device or delete it. Nothing is stored on a server.',
};

export default function LocalDataPage() {
    return (
        <InfoPage
            title="Your data on this device"
            intro="Xenkio has no accounts. Drafts, histories and settings live in this browser, and only what you send on purpose is stored elsewhere, such as a link you shorten or feedback you submit"
        >
            <Sheet>
                <LocalDataManager />
            </Sheet>
        </InfoPage>
    );
}
