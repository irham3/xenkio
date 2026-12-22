import { Metadata } from 'next';
import SqlFormatterClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'SQL Formatter & Beautifier',
    description:
        'Format, beautify, and clean up SQL queries instantly. Supports MySQL, PostgreSQL, SQLite, SQL Server, Oracle PL/SQL, and more. 100% client-side.',
    keywords: [
        'sql formatter',
        'sql beautifier',
        'format sql online',
        'sql prettifier',
        'mysql formatter',
        'postgresql formatter',
        'sql indent',
        'sql query formatter',
    ],
};

export default function SqlFormatterPage() {
    return (
        <ToolPage
            slug="sql-formatter"
            name="SQL Formatter"
            category="DeveloperApplication"
            description="Format, beautify, and clean up SQL queries instantly. Supports multiple SQL dialects."
            features={[
                'Format SQL queries',
                'Support for MySQL, PostgreSQL, SQLite, SQL Server, Oracle PL/SQL',
                'Customizable indentation and keyword case',
                'One-click copy and download',
                '100% client-side processing',
            ]}
            tool={<SqlFormatterClient />}
        >
            {/* Educational Content */}
            <GuideSection title="What formatting does not do">
                <p>Formatting changes indentation, line breaks and letter case, not what the query does.</p>
                <p>It does not check the query against your database, so a formatted query can still fail to run.</p>
                <p>Pick the dialect that matches your database, because other dialects may reject its syntax.</p>
            </GuideSection>
        </ToolPage>
    );
}
