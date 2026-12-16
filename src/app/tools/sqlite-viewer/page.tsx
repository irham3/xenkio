import { Metadata } from 'next';
import { SqliteViewer } from '@/features/sqlite-viewer/components/sqlite-viewer';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'SQLite Viewer | Open .db and .sqlite Files Online',
    description:
        'Open a SQLite database in your browser: browse tables and schema, run read-only SQL and export results to CSV. The file stays on your device.',
    keywords: ['sqlite viewer', 'open sqlite file', 'db file viewer', 'sqlite browser online', 'sqlite to csv'],
    alternates: { canonical: '/tools/sqlite-viewer' },
};

export default function SqliteViewerPage() {
    return (
        <ToolPage
            slug="sqlite-viewer"
            name="SQLite Viewer"
            category="DeveloperApplication"
            description="Open a SQLite database, browse its tables, run read-only queries and export CSV."
            features={['Tables, views and schema', 'Read-only SQL', 'Paged results', 'CSV export', 'No upload']}
            tool={<SqliteViewer />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">Limits</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>The database is held in memory, up to 1 GB, and less on phones.</li>
                        <li>Nothing can be changed or saved back. Queries that write are refused.</li>
                        <li>Changes still waiting in a separate -wal file are not included.</li>
                        <li>Encrypted databases cannot be opened.</li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
