'use client';

import { useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices } from '@/components/tools/spread';
import { buildCommands, type OriginAction, type System } from '../lib/commands';

const SYSTEMS: { value: System; label: string }[] = [
    { value: 'mac', label: 'macOS' },
    { value: 'windows', label: 'Windows' },
];
const ORIGINS: { value: OriginAction; label: string }[] = [
    { value: 'keep', label: 'Keep' },
    { value: 'remove', label: 'Remove' },
    { value: 'set', label: 'Change' },
];

export function SystemCommands({
    filename,
    onFilenameChange,
}: {
    filename: string;
    onFilenameChange: (name: string) => void;
}) {
    const [system, setSystem] = useState<System>('mac');
    const [created, setCreated] = useState('');
    const [modified, setModified] = useState('');
    const [origin, setOrigin] = useState<OriginAction>('keep');
    const [url, setUrl] = useState('');

    const commands = buildCommands({ system, filename, created, modified, origin, url });
    const originLabel = system === 'mac' ? 'Where from' : 'Download source';

    return (
        <section aria-labelledby="system-info" className="space-y-4 border-t border-dashed border-gray-300 pt-8">
            <div className="space-y-1.5">
                <h2 id="system-info" className="text-xl font-semibold text-ink">
                    File dates and {originLabel.toLowerCase()}
                </h2>
                <p className="max-w-[70ch] text-gray-600">
                    Your computer stores these outside the file, so a website cannot change them. Choose the new values,
                    then run the command yourself.
                </p>
            </div>

            <Choices<System>
                legend="Your computer"
                showLegend
                name="system"
                options={SYSTEMS}
                value={system}
                onChange={setSystem}
            />

            <label className="block space-y-1.5 font-medium text-ink">
                File name
                <input
                    className="field w-full font-normal"
                    value={filename}
                    onChange={(e) => onFilenameChange(e.target.value)}
                    placeholder="report.pdf"
                    autoComplete="off"
                    spellCheck={false}
                />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
                <label className="block min-w-0 space-y-1.5 font-medium text-ink">
                    Created
                    <input
                        type="datetime-local"
                        step={1}
                        className="field w-full font-normal"
                        value={created}
                        onChange={(e) => setCreated(e.target.value)}
                    />
                </label>
                <label className="block min-w-0 space-y-1.5 font-medium text-ink">
                    Modified
                    <input
                        type="datetime-local"
                        step={1}
                        className="field w-full font-normal"
                        value={modified}
                        onChange={(e) => setModified(e.target.value)}
                    />
                </label>
            </div>

            <Choices<OriginAction>
                legend={originLabel}
                showLegend
                name="origin"
                options={ORIGINS}
                value={origin}
                onChange={setOrigin}
            />

            {origin === 'set' && (
                <label className="block space-y-1.5 font-medium text-ink">
                    New address
                    <input
                        type="url"
                        className="field w-full font-normal"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://example.com/report.pdf"
                        autoComplete="off"
                    />
                </label>
            )}

            {commands ? (
                <div className="space-y-3">
                    <pre
                        tabIndex={0}
                        aria-label="Command to run"
                        className="overflow-x-auto rounded-xl bg-solid p-4 font-mono text-sm leading-relaxed text-white"
                    >
                        <code>{commands}</code>
                    </pre>
                    <CopyButton value={commands} label="Copy command" />
                    <p className="text-gray-600">
                        {system === 'mac'
                            ? "Open Terminal in the folder that holds the file, then paste. Changing the created date needs Apple's Command Line Tools. Removing a Where from that does not exist shows an error you can ignore."
                            : 'Open PowerShell in the folder that holds the file, then paste.'}
                    </p>
                </div>
            ) : (
                <p className="text-gray-600">
                    Enter a file name and pick a date or a {originLabel.toLowerCase()} change to get the command.
                </p>
            )}
        </section>
    );
}
