'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Leaf } from '@/components/tools/spread';
import { cn } from '@/lib/utils';
import { MarkdownPreview } from './markdown-preview';

interface PreviewPanelProps {
    html: string;
    markdown: string;
    onDownload: () => void;
    heightClass: string;
}

export function PreviewPanel({ html, markdown, onDownload, heightClass }: PreviewPanelProps) {
    const [copied, setCopied] = useState(false);
    const isEmpty = !markdown.trim();

    const copyHtml = async () => {
        try {
            await navigator.clipboard.writeText(html);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Could not copy the HTML');
        }
    };

    return (
        <Leaf
            title="Preview"
            actions={
                !isEmpty && (
                    <>
                        <button type="button" onClick={onDownload} className="link-action">
                            Download HTML
                        </button>
                        <button type="button" onClick={copyHtml} className="link-action">
                            {copied ? 'Copied' : 'Copy HTML'}
                        </button>
                    </>
                )
            }
        >
            <MarkdownPreview html={html} isEmpty={isEmpty} className={cn('flex-1', heightClass)} />
        </Leaf>
    );
}
