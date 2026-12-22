'use client';

import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { BROWSERS, buildCommand, INSTALL, parseLinks, type Mode, type Quality, type System } from '../lib/commands';

const SYSTEMS: { value: System; label: string }[] = [
    { value: 'mac', label: 'macOS or Linux' },
    { value: 'windows', label: 'Windows' },
];
const MODES: { value: Mode; label: string }[] = [
    { value: 'video', label: 'Video' },
    { value: 'audio', label: 'Audio only (MP3)' },
];
const QUALITIES: { value: Quality; label: string }[] = [
    { value: 'best', label: 'Best' },
    { value: '1080', label: '1080p' },
    { value: '720', label: '720p' },
    { value: '480', label: '480p' },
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
        <Spread>
            <Leaf
                title="Links"
                htmlFor="video-links"
                foot="Save only videos you own or have permission to keep. These sites restrict downloads in their terms."
            >
                <p className="text-gray-600">One YouTube, Instagram or TikTok link per line</p>
                <textarea
                    id="video-links"
                    className="ruled w-full"
                    value={links}
                    onChange={(e) => setLinks(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    autoComplete="off"
                    spellCheck={false}
                />
                {urls.length > 0 && (
                    <p className="text-gray-600">
                        {urls.length} link{urls.length === 1 ? '' : 's'}:{' '}
                        {[...new Set(urls.map((u) => u.platform))].join(', ')}
                    </p>
                )}
                {rejected.length > 0 && (
                    <ErrorSlip>
                        Skipped {rejected.length} line{rejected.length === 1 ? '' : 's'} that{' '}
                        {rejected.length === 1 ? 'is' : 'are'} not a YouTube, Instagram or TikTok link.
                    </ErrorSlip>
                )}
            </Leaf>

            <Leaf title="Command">
                <p className="text-gray-600">
                    A website cannot download these videos for you, so this builds a command for yt-dlp. You run it on
                    your own computer and the file goes straight to your disk.
                </p>

                <Choices
                    legend="Your computer"
                    showLegend
                    name="system"
                    options={SYSTEMS}
                    value={system}
                    onChange={setSystem}
                />
                <Choices legend="Save as" showLegend name="mode" options={MODES} value={mode} onChange={setMode} />
                {mode === 'video' && (
                    <Choices
                        legend="Quality"
                        showLegend
                        name="quality"
                        options={QUALITIES}
                        value={quality}
                        onChange={setQuality}
                    />
                )}

                <label className="flex min-h-11 items-center gap-3 text-ink">
                    <input
                        type="checkbox"
                        className="size-5 accent-primary"
                        checked={login}
                        onChange={(e) => setLogin(e.target.checked)}
                    />
                    Use my browser&apos;s login (Instagram often needs it)
                </label>
                {login && (
                    <Choices
                        legend="Browser"
                        showLegend
                        name="browser"
                        options={BROWSERS.map((b): { value: string; label: string } => ({
                            value: b,
                            label: b[0].toUpperCase() + b.slice(1),
                        }))}
                        value={browser}
                        onChange={setBrowser}
                    />
                )}

                {command ? (
                    <div className="space-y-3">
                        <pre tabIndex={0} aria-label="Download command" className="ruled whitespace-pre-wrap break-all">
                            <code>{command}</code>
                        </pre>
                        <CopyButton value={command} label="Copy command" />
                        <p className="text-gray-600">
                            Open {system === 'mac' ? 'Terminal' : 'PowerShell'} in the folder where the file should go,
                            then paste. First time only, install the tools with{' '}
                            <code className="font-mono break-all text-ink">{INSTALL[system]}</code>.
                        </p>
                    </div>
                ) : (
                    <p className="text-gray-600">Paste a link to get the command.</p>
                )}
            </Leaf>
        </Spread>
    );
}
