'use client';

import { useMemo, useState } from 'react';
import { Info } from '@phosphor-icons/react';
import { Choice, CopyButton } from '@/components/shared';
import { BROWSERS, buildCommand, INSTALL, parseLinks, type Mode, type Quality, type System } from '../lib/commands';

const SYSTEMS: [System, string][] = [
    ['mac', 'macOS or Linux'],
    ['windows', 'Windows'],
];
const MODES: [Mode, string][] = [
    ['video', 'Video'],
    ['audio', 'Audio only (MP3)'],
];
const QUALITIES: [Quality, string][] = [
    ['best', 'Best'],
    ['1080', '1080p'],
    ['720', '720p'],
    ['480', '480p'],
];

export function VideoDownloader() {
    const [system, setSystem] = useState<System>('mac');
    const [mode, setMode] = useState<Mode>('video');
    const [quality, setQuality] = useState<Quality>('best');
    const [links, setLinks] = useState('');
    const [login, setLogin] = useState(false);
    const [browser, setBrowser] = useState<string>('chrome');

    const { urls, rejected } = useMemo(() => parseLinks(links), [links]);
    const command = buildCommand({ system, mode, quality, links, login, browser });

    return (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
            <section aria-labelledby="links-heading" className="panel space-y-4 p-5 lg:col-span-2">
                <h2 id="links-heading" className="text-lg font-semibold text-ink">
                    Links
                </h2>
                <label className="block space-y-1.5 text-sm font-medium text-ink">
                    One YouTube, Instagram or TikTok link per line
                    <textarea
                        className="field min-h-36 w-full font-mono text-xs"
                        value={links}
                        onChange={(e) => setLinks(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        autoComplete="off"
                        spellCheck={false}
                    />
                </label>
                {urls.length > 0 && (
                    <p className="text-sm text-gray-600">
                        {urls.length} link{urls.length === 1 ? '' : 's'}:{' '}
                        {[...new Set(urls.map((u) => u.platform))].join(', ')}
                    </p>
                )}
                {rejected.length > 0 && (
                    <p role="alert" className="text-sm text-red-700">
                        Skipped {rejected.length} line{rejected.length === 1 ? '' : 's'} that{' '}
                        {rejected.length === 1 ? 'is' : 'are'} not a YouTube, Instagram or TikTok link.
                    </p>
                )}
                <p className="flex gap-2 text-sm text-gray-600">
                    <Info weight="bold" size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                        Save only videos you own or have permission to keep. These sites restrict downloads in their
                        terms.
                    </span>
                </p>
            </section>

            <section aria-labelledby="command-heading" className="panel space-y-4 p-5 lg:col-span-3">
                <div className="space-y-1.5">
                    <h2 id="command-heading" className="text-lg font-semibold text-ink">
                        Command
                    </h2>
                    <p className="text-sm text-gray-600">
                        A website cannot download these videos for you, so this builds a command for yt-dlp. You run it
                        on your own computer and the file goes straight to your disk.
                    </p>
                </div>

                <Choice legend="Your computer" name="system" options={SYSTEMS} value={system} onChange={setSystem} />
                <Choice legend="Save as" name="mode" options={MODES} value={mode} onChange={setMode} />
                {mode === 'video' && (
                    <Choice legend="Quality" name="quality" options={QUALITIES} value={quality} onChange={setQuality} />
                )}

                <div className="space-y-2">
                    <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-ink">
                        <input
                            type="checkbox"
                            className="size-5 accent-primary"
                            checked={login}
                            onChange={(e) => setLogin(e.target.checked)}
                        />
                        Use my browser&apos;s login (Instagram often needs it)
                    </label>
                    {login && (
                        <Choice
                            legend="Browser"
                            name="browser"
                            options={BROWSERS.map((b): [string, string] => [b, b[0].toUpperCase() + b.slice(1)])}
                            value={browser}
                            onChange={setBrowser}
                        />
                    )}
                </div>

                {command ? (
                    <div className="space-y-3">
                        <pre
                            tabIndex={0}
                            aria-label="Download command"
                            className="overflow-x-auto rounded-xl bg-solid p-4 font-mono text-xs leading-relaxed text-white"
                        >
                            <code>{command}</code>
                        </pre>
                        <CopyButton value={command} label="Copy command" />
                        <p className="text-sm text-gray-600">
                            Open {system === 'mac' ? 'Terminal' : 'PowerShell'} in the folder where the file should go,
                            then paste. First time only, install the tools with{' '}
                            <code className="font-mono text-xs">{INSTALL[system]}</code>.
                        </p>
                    </div>
                ) : (
                    <p className="text-sm text-gray-600">Paste a link to get the command.</p>
                )}
            </section>
        </div>
    );
}
