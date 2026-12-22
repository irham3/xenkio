import Link from 'next/link';

export function JsonToCsvContent() {
    return (
        <div className="mt-12 grid gap-10 border-t border-gray-200 pt-12 min-[54rem]:grid-cols-2">
            <section className="space-y-4">
                <h2 className="text-xl font-semibold tracking-tight text-ink">How JSON maps to columns</h2>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
                    <li>Each item of a top-level array becomes a row.</li>
                    <li>
                        Flatten object turns nested objects into columns such as <code>user.name</code>.
                    </li>
                    <li>
                        Arrays are written as JSON text, and <code>null</code> becomes an empty cell.
                    </li>
                </ul>
            </section>
            <section className="space-y-4">
                <h2 className="text-xl font-semibold tracking-tight text-ink">Spreadsheet safety and limits</h2>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
                    <li>
                        Keep Escape formulas on for untrusted data: it adds an apostrophe to text starting with =, +, -
                        or @ so spreadsheets do not run it.
                    </li>
                    <li>Excel BOM helps Excel show accented characters correctly.</li>
                    <li>
                        Very large files are limited by your device&apos;s memory. For a JSON or NDJSON file of hundreds
                        of megabytes, or to query it with SQL, open it in the{' '}
                        <Link
                            href="/tools/csv-editor"
                            className="font-medium text-primary-800 underline-offset-4 hover:underline"
                        >
                            CSV Editor and SQL Studio
                        </Link>
                        .
                    </li>
                </ul>
            </section>
        </div>
    );
}
