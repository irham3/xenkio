import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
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
        <div className="flex min-h-screen flex-col bg-surface">
            <Navbar />
            <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-4 py-12 sm:px-6">
                <div className="flex flex-col gap-3">
                    <h1 className="text-4xl font-semibold tracking-tight text-ink">My desk</h1>
                    <p className="text-lg text-gray-600">The tools you keep, in this browser only.</p>
                </div>
                <MyTools />
                <DownloadManager />
                <p className="text-gray-600">
                    <Link href="/local-data" className="font-semibold text-brand underline underline-offset-4">
                        Export or delete everything Xenkio keeps here
                    </Link>
                </p>
            </main>
            <Footer />
        </div>
    );
}
