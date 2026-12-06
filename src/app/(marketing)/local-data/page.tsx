import type { Metadata } from 'next';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { LocalDataManager } from '@/components/local-data/local-data-manager';

export const metadata: Metadata = {
    title: 'Your data on this device',
    description:
        'See what Xenkio saves in your browser, export it to a file, restore it on another device or delete it. Nothing is stored on a server.',
};

export default function LocalDataPage() {
    return (
        <div className="flex min-h-screen flex-col bg-surface">
            <Navbar />
            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 py-16 sm:px-6">
                <div className="flex flex-col gap-4">
                    <h1 className="text-balance text-4xl font-semibold tracking-tight text-gray-950">
                        Your data on this device
                    </h1>
                    <p className="text-lg leading-relaxed text-gray-600">
                        Xenkio has no accounts and no server-side storage. Drafts, histories and settings live in this
                        browser only. Here you can see them, move them to another browser as a file, or delete them.
                    </p>
                </div>
                <LocalDataManager />
            </main>
            <Footer />
        </div>
    );
}
