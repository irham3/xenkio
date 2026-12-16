'use client';

import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { CATEGORY_TINTS, ToolIcon } from '@/components/icons/ki';
import { clearHandoff, handOff } from '@/lib/file-handoff';
import { KIND_LABEL, KIND_TOOLS, kindOf, type FileKind } from '@/lib/file-kinds';
import { cn } from '@/lib/utils';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

type Picked = { file: File; kind: FileKind | null };

/** Text being typed or pasted somewhere else is not a file for this box. */
const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea'));

/**
 * Suggests tools from the name and type of a file, and passes the file to the one
 * opened. It stays in this tab's memory: nothing here reads, stores or sends it.
 */
export function FileFinder() {
    const inputId = useId();
    const [picked, setPicked] = useState<Picked | null>(null);
    const [dragging, setDragging] = useState(false);

    const pick = (file: File | undefined) => {
        if (file) setPicked({ file, kind: kindOf(file.name, file.type) });
    };
    useEffect(() => {
        // Back on this page, a file meant for a tool that never opened is dropped.
        clearHandoff();
        const onPaste = (event: ClipboardEvent) => {
            const file = event.clipboardData?.files[0];
            if (!file || isTyping(event.target)) return;
            event.preventDefault();
            setPicked({ file, kind: kindOf(file.name, file.type) });
        };
        window.addEventListener('paste', onPaste);
        return () => window.removeEventListener('paste', onPaste);
    }, []);
    const tools = picked?.kind ? toolsBySlug(KIND_TOOLS[picked.kind]) : [];

    return (
        <section aria-labelledby="got-a-file" className="mx-auto mt-8 w-full max-w-[74rem] px-4 sm:px-8">
            <div className="flex flex-col gap-5 rounded-[1.875rem] bg-surface p-4 shadow-lift sm:p-6">
                <h2 id="got-a-file" className="px-2 text-2xl font-semibold tracking-tight text-ink">
                    Got a file?
                </h2>
                <div
                    onDragOver={(event) => {
                        event.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(event) => {
                        event.preventDefault();
                        setDragging(false);
                        pick(event.dataTransfer.files[0]);
                    }}
                    className={cn(
                        'flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors',
                        dragging ? 'border-solid bg-washi-deep' : 'border-gray-300',
                    )}
                >
                    <UploadSimple className="size-8 text-gray-600" weight="bold" aria-hidden="true" />
                    <p className="text-pretty text-gray-700">Drop or paste a file here and see which tools fit it.</p>
                    <label
                        htmlFor={inputId}
                        className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-solid px-5 text-sm font-medium text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary-600"
                    >
                        Choose a file
                        <input
                            id={inputId}
                            type="file"
                            className="sr-only"
                            onChange={(event) => pick(event.target.files?.[0])}
                        />
                    </label>
                    <p className="text-sm text-gray-600">
                        Nothing is uploaded. Pick a tool and it opens with your file.
                    </p>
                </div>

                {picked && (
                    <div aria-live="polite" className="flex flex-col gap-3">
                        {picked.kind ? (
                            <>
                                <p className="px-1 text-sm font-semibold text-gray-700">
                                    <span className="break-all">{picked.file.name}</span> looks like{' '}
                                    {KIND_LABEL[picked.kind]}. These fit:
                                </p>
                                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                    {tools.map((tool) => (
                                        <li key={tool.slug}>
                                            <Link
                                                href={tool.href}
                                                onClick={(event) => {
                                                    // A new tab starts with empty memory.
                                                    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                                                    handOff(picked.file, tool.href);
                                                }}
                                                style={{ backgroundColor: CATEGORY_TINTS[tool.categoryId] }}
                                                className="theme-fixed flex min-h-16 items-center gap-3 rounded-[0.375rem_1.125rem_1.125rem_1.125rem] px-3.5 text-[0.9375rem] font-semibold tracking-tight text-ink shadow-soft transition-transform hover:-translate-y-0.5"
                                            >
                                                <ToolIcon
                                                    slug={toolSlug(tool)}
                                                    categoryId={tool.categoryId}
                                                    size={40}
                                                />
                                                {tool.title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        ) : (
                            <p className="px-1 text-gray-700">
                                We do not have a tool for this type yet.{' '}
                                <Link href="/tools" className="font-medium text-ink underline underline-offset-4">
                                    Browse all tools
                                </Link>
                            </p>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
