
import React from 'react';

export function JsonToCsvContent() {
    return (
        <div className="mt-12 space-y-12 border-t border-gray-200 pt-12">
            {/* Quick Guide Section */}
            <section>
                <h2 className="text-xl font-semibold tracking-tight text-ink mb-6">
                    How to Convert JSON to CSV in seconds
                </h2>
                <div className="grid md:grid-cols-3 gap-6">
                    <div className="flex flex-col gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">1</div>
                        <h3 className="font-semibold text-ink">Paste JSON Data</h3>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Copy your JSON data and paste it into the left input panel. You can also drag and drop a .json file directly.
                        </p>
                    </div>
                    <div className="flex flex-col gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">2</div>
                        <h3 className="font-semibold text-ink">Customize Output</h3>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Select your preferred delimiter (comma, tab, etc.) and enable object flattening for nested data structures.
                        </p>
                    </div>
                    <div className="flex flex-col gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-washi-deep text-sm font-semibold text-ink">3</div>
                        <h3 className="font-semibold text-ink">Download CSV</h3>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Click &quot;Download&quot; to save your file or copy the CSV data directly to your clipboard for immediate use.
                        </p>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section>
                <div className="mb-6">
                    <h2 className="text-xl font-semibold tracking-tight text-ink mb-2">Why use our JSON to CSV Converter?</h2>
                    <p className="max-w-2xl text-gray-600">
                        Powerful features designed for developers and data analysts who need quick, reliable data conversion.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="border-t border-gray-200 pt-4">
                        <h3 className="font-semibold text-ink mb-2">Smart Flattening</h3>
                        <p className="text-gray-600 text-sm">
                            Automatically converts complex nested JSON objects into flat CSV rows using dot notation headers.
                        </p>
                    </div>

                    <div className="border-t border-gray-200 pt-4">
                        <h3 className="font-semibold text-ink mb-2">100% Client-Side Secure</h3>
                        <p className="text-gray-600 text-sm">
                            Your data never leaves your browser. Conversion happens locally, ensuring maximum privacy for sensitive data.
                        </p>
                    </div>

                    <div className="border-t border-gray-200 pt-4">
                        <h3 className="font-semibold text-ink mb-2">Table Preview</h3>
                        <p className="text-gray-600 text-sm">
                            Instantly preview your data in a structured table format before downloading to verify column alignment.
                        </p>
                    </div>

                    <div className="border-t border-gray-200 pt-4">
                        <h3 className="font-semibold text-ink mb-2">Instant Conversion</h3>
                        <p className="text-gray-600 text-sm">
                            Enjoy real-time preview as you type or paste. No waiting for server uploads or processing queues.
                        </p>
                    </div>

                    <div className="border-t border-gray-200 pt-4">
                        <h3 className="font-semibold text-ink mb-2">Error Validation</h3>
                        <p className="text-gray-600 text-sm">
                            Built-in JSON validator highlights syntax errors instantly so you can fix your data before conversion.
                        </p>
                    </div>

                    <div className="border-t border-gray-200 pt-4">
                        <h3 className="font-semibold text-ink mb-2">Flexible Delimiters</h3>
                        <p className="text-gray-600 text-sm">
                            Choose between standard comma (,), semicolon (;), tab (\t), or pipe (|) delimiters for compatibility.
                        </p>
                    </div>
                </div>
            </section>

            {/* SEO Content / FAQ */}
            <section>
                <div className="panel p-6 sm:p-8">
                    <h2 className="text-xl font-semibold tracking-tight text-ink mb-6">Frequently Asked Questions</h2>

                    <div className="space-y-6">
                        <div>
                            <h3 className="font-semibold text-ink mb-2">Is my JSON data safe?</h3>
                            <p className="text-gray-600 text-sm">
                                Yes, absolutely. This tool runs entirely in your web browser using JavaScript. No data is sent to our servers, making it safe for confidential or sensitive information.
                            </p>
                        </div>

                        <div>
                            <h3 className="font-semibold text-ink mb-2">How do I handle nested JSON objects?</h3>
                            <p className="text-gray-600 text-sm">
                                By default, our tool enables &quot;Flatten Object&quot; mode. This converts nested structures (like <code>{`{"user": {"name": "John"}}`}</code>) into dot-notation columns (e.g., <code>user.name</code>). You can convert complex API responses directly into flat spreadsheets.
                            </p>
                        </div>

                        <div>
                            <h3 className="font-semibold text-ink mb-2">Can I convert large JSON files?</h3>
                            <p className="text-gray-600 text-sm">
                                Files of a few megabytes convert quickly. Because everything runs on your device, very large files are limited by its memory and may take a while; the table preview shows the first 500 rows, while the CSV contains all of them.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
