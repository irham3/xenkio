'use client';

import { Button } from '@/components/ui/button';
import { Copy, Check } from '@phosphor-icons/react/dist/ssr';

interface CssOutputProps {
    css: string;
    copied: boolean;
    onCopy: () => void;
}

export function CssOutput({ css, copied, onCopy }: CssOutputProps): React.ReactElement {
    return (
        <div className="panel overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
                <span className="text-sm font-semibold text-gray-700">Generated CSS</span>
                <Button onClick={onCopy} variant="outline" className="h-11 text-xs gap-1.5">
                    {copied ? (
                        <Check className="w-3 h-3 text-success-600" weight="bold" />
                    ) : (
                        <Copy className="w-3 h-3" weight="bold" />
                    )}
                    {copied ? 'Copied' : 'Copy CSS'}
                </Button>
            </div>
            <pre className="p-4 text-xs text-gray-700 bg-surface overflow-x-auto leading-relaxed font-mono max-h-72 overflow-y-auto whitespace-pre-wrap">
                {css}
            </pre>
        </div>
    );
}
