import type { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { CsvEditorClient } from './client';

export const metadata: Metadata = {
    title: 'CSV Editor and SQL Data Studio for Big Files',
    description:
        'Open CSV, Excel, JSON and Parquet files of hundreds of MB in your browser. Edit, clean, profile and chart them, join files with SQL, and export to CSV, Excel, Parquet or SQL.',
    keywords: [
        'csv editor',
        'large csv viewer',
        'open big csv file',
        'csv to sql',
        'csv to json',
        'csv to parquet',
        'query csv with sql',
        'csv cleaner',
        'remove duplicates csv',
        'duckdb online',
        'edit csv online',
        'olah csv',
    ],
};

export default function CsvEditorPage() {
    return (
        <ToolPage
            slug="csv-editor"
            name="CSV Editor and SQL Data Studio"
            category="DeveloperApplication"
            features={[
                'Opens CSV, TSV, Excel (XLSX), JSON, NDJSON and Parquet files of hundreds of MB',
                'Detects the delimiter, header row and column types',
                'Column profile with empty cells, distinct values, range, top values and a histogram',
                'Grid that only draws visible rows, with sort, filters, search and cell editing',
                'Trim, remove duplicates, fill empty cells, split, merge, find and replace, change type',
                'SQL across several files, with joins, examples from your columns and saved query history',
                'Bar, line, scatter and pie charts',
                'Export to CSV, TSV, Excel, JSON, NDJSON, Parquet, SQL INSERT and Markdown',
                'Undo and redo',
                'Runs on your device with DuckDB; nothing is uploaded',
            ]}
            tool={<CsvEditorClient />}
        >
            <ToolGuide
                title="How does the CSV editor open files this large?"
                summary="CSV Editor and SQL Data Studio runs DuckDB, a column database, inside your browser as WebAssembly. Each file you add becomes a table. The grid asks DuckDB only for the rows on screen, so a file with a million rows scrolls as smoothly as one with ten."
                questions={[
                    {
                        question: 'How big a file can it open?',
                        answer: 'Hundreds of megabytes, limited by your device memory rather than by the tool. A generated CSV with one million rows and five columns (33 MB) loads in under half a second on a laptop, and a GROUP BY over it takes about 30 ms.',
                    },
                    {
                        question: 'Can I join two files?',
                        answer: 'Yes. Add both files, open the SQL tab and write a query such as SELECT * FROM orders JOIN customers USING (customer_id). The rows of the last query are saved as a table called result, which you can sort, chart and export.',
                    },
                    {
                        question: 'Is my data uploaded?',
                        answer: 'No. Files are read on your device. The only download is the DuckDB engine (about 7.7 MB) and, the first time you open Parquet, JSON or Excel, a small reader for that format, all from this site.',
                    },
                    {
                        question: 'Which export should I pick for Excel?',
                        answer: 'Excel (XLSX) keeps types. For CSV, tick Add a BOM so Excel shows accents and emoji correctly, and keep formula protection on if the file will be opened by other people.',
                    },
                ]}
            />
        </ToolPage>
    );
}
