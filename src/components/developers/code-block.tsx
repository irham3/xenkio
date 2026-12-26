import { CopyButton } from '@/components/shared/copy-button';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
    code: string;
    /** What the code is, for screen readers, such as "Install command". */
    name: string;
}

/** Breaks a command between words only, so an option such as --pages stays in one piece. */
export function Command({ children }: { children: string }) {
    return children.split(' ').map((word, index) => (
        <span key={index}>
            {index > 0 && ' '}
            <span className="inline-block">{word}</span>
        </span>
    ));
}

/** Code to copy. A command wraps so all of it can be read; longer code scrolls sideways on its own. */
export function CodeBlock({ code, name }: CodeBlockProps) {
    const isCommand = !code.includes('\n');
    return (
        <div
            className={cn(
                'flex rounded-lg bg-gray-100 p-2 pl-4',
                isCommand ? 'items-start gap-2' : 'flex-col-reverse sm:flex-row sm:items-start sm:gap-2',
            )}
        >
            <pre
                tabIndex={isCommand ? undefined : 0}
                role={isCommand ? undefined : 'region'}
                aria-label={isCommand ? undefined : name}
                className={cn(
                    'min-w-0 flex-1 py-2 font-mono text-[0.9375rem] leading-relaxed text-ink',
                    isCommand ? 'whitespace-pre-wrap' : 'overflow-x-auto',
                )}
            >
                <code>{isCommand ? <Command>{code}</Command> : code}</code>
            </pre>
            <CopyButton value={code} variant="ghost" className="min-h-10 shrink-0 self-end sm:self-start" />
        </div>
    );
}
