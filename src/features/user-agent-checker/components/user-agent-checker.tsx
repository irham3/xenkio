'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Leaf, Spread } from '@/components/tools/spread';
import { useUserAgent } from '../hooks/use-user-agent';

export function UserAgentChecker() {
    const { parsed, ua, isCustomMode, detectFromBrowser, parseCustom } = useUserAgent();
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!ua) return;
        try {
            await navigator.clipboard.writeText(ua);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const rows = parsed
        ? [
              {
                  label: 'Browser',
                  value: [parsed.browser.name, parsed.browser.majorVersion].filter(Boolean).join(' '),
                  sub: parsed.browser.version && `Full version: ${parsed.browser.version}`,
              },
              {
                  label: 'Operating system',
                  value: parsed.os.name,
                  sub: parsed.os.version && `Version: ${parsed.os.version}`,
              },
              { label: 'Device type', value: parsed.device.type, sub: parsed.device.model || parsed.device.brand },
              {
                  label: 'Rendering engine',
                  value: parsed.engine.name,
                  sub: parsed.engine.version && `Version: ${parsed.engine.version}`,
              },
              { label: 'CPU architecture', value: parsed.cpu.architecture },
              { label: 'Bot / crawler', value: parsed.isBot ? 'Detected' : 'No' },
          ]
        : [];

    return (
        <Spread>
            <Leaf
                title="User agent string"
                htmlFor="ua-input"
                actions={
                    isCustomMode && (
                        <button type="button" onClick={detectFromBrowser} className="link-action">
                            Use my browser
                        </button>
                    )
                }
                foot={isCustomMode ? 'Reading the string you typed' : "This is your own browser's string"}
            >
                <textarea
                    id="ua-input"
                    value={ua}
                    onChange={(event) => parseCustom(event.target.value)}
                    placeholder="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36…"
                    spellCheck={false}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title="What it says"
                actions={
                    <button type="button" onClick={handleCopy} disabled={!ua} className="btn-primary">
                        {copied ? 'Copied' : 'Copy UA'}
                    </button>
                }
            >
                {parsed ? (
                    <>
                        <dl className="divide-y divide-dashed divide-gray-300">
                            {rows.map((row) => (
                                <div key={row.label} className="grid grid-cols-[minmax(0,9rem)_1fr] gap-x-4 py-2.5">
                                    <dt className="text-gray-600">{row.label}</dt>
                                    <dd className="min-w-0 wrap-break-word">
                                        <span className="block text-lg font-semibold text-ink">
                                            {row.value || 'Unknown'}
                                        </span>
                                        {row.sub && (
                                            <span className="block text-[0.9375rem] text-gray-600">{row.sub}</span>
                                        )}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        {parsed.notes.map((note) => (
                            <p key={note} className="text-[0.9375rem] text-pretty text-gray-600">
                                {note}
                            </p>
                        ))}
                    </>
                ) : (
                    <p className="text-gray-600">
                        {isCustomMode ? 'Paste a user agent string to parse it' : 'Detecting your browser…'}
                    </p>
                )}
            </Leaf>
        </Spread>
    );
}
