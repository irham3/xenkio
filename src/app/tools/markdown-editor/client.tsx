'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useMarkdownEditor } from '@/features/markdown-editor/hooks/use-markdown-editor';
import { downloadFile, getCharacterCount, getLineCount } from '@/features/markdown-editor/lib/markdown-utils';
import { continueList, indentLines, prefixLines, type TextEdit } from '@/features/markdown-editor/lib/editing';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { cn } from '@/lib/utils';
import { Toolbar } from '@/features/markdown-editor/components/toolbar';
import { MarkdownHeader } from '@/features/markdown-editor/components/markdown-header';
import { EditorPanel } from '@/features/markdown-editor/components/editor-panel';
import { PreviewPanel } from '@/features/markdown-editor/components/preview-panel';
import { toast } from 'sonner';
import { useHandedText } from '@/components/tools/use-handed-text';

export function MarkdownEditorClient({
    initialValue,
    hideSampleButton,
    heightClass = 'lg:h-[70vh]',
    wrapperClass = 'w-full pt-4 pb-4',
}: { initialValue?: string; hideSampleButton?: boolean; heightClass?: string; wrapperClass?: string } = {}) {
    const {
        markdown,
        html,
        viewMode,
        setViewMode,
        updateMarkdown,
        clearMarkdown,
        resetToSample,
        undo,
        redo,
        canUndo,
        canRedo,
        isMounted,
    } = useMarkdownEditor(initialValue);

    // After the saved draft is restored, or the draft would replace the file.
    useHandedText((text) => {
        updateMarkdown(text);
        toast('Your file replaced the draft', { action: { label: 'Undo', onClick: undo } });
    }, isMounted);

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fsTextareaRef = useRef<HTMLTextAreaElement>(null);

    const [isFullscreen, setIsFullscreen] = useState(false);

    // Handle escape key to exit fullscreen
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isFullscreen) {
                setIsFullscreen(false);
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isFullscreen]);

    // Lock body scroll when fullscreen
    useEffect(() => {
        if (isFullscreen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isFullscreen]);

    const handleDownloadMarkdown = () => {
        downloadFile(markdown, 'document.md', 'text/markdown');
    };

    const handleDownloadHtml = () => {
        const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'">
  <title>Markdown Document</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 2rem; color: #1f2328; }
    h1, h2 { border-bottom: 1px solid #d0d7de; padding-bottom: 0.3em; }
    code { background: rgba(175, 184, 193, 0.2); padding: 0.2em 0.4em; border-radius: 6px; font-family: ui-monospace, monospace; }
    pre { background: #f6f8fa; padding: 16px; border-radius: 6px; overflow: auto; }
    pre code { background: transparent; padding: 0; }
    blockquote { border-left: 0.25em solid #d0d7de; padding-left: 1em; color: #656d76; margin: 0; }
    table { border-collapse: collapse; } th, td { border: 1px solid #d0d7de; padding: 6px 13px; }
    th { background: #f6f8fa; } a { color: #0969da; text-decoration: none; }
    ul, ol { padding-left: 2em; }
  </style>
</head>
<body>${html}</body>
</html>`;
        downloadFile(fullHtml, 'document.html', 'text/html');
    };

    const words = useMemo(() => countWords(markdown), [markdown]);
    const chars = getCharacterCount(markdown);
    const lines = getLineCount(markdown);

    const formattedChars = isMounted ? chars.toLocaleString() : chars.toString();
    const formattedWords = isMounted ? words.toLocaleString() : words.toString();
    const formattedLines = isMounted ? lines.toLocaleString() : lines.toString();

    const applyFormatting = useCallback(
        (prefix: string, suffix: string = '', defaultValue: string = '') => {
            const textarea = isFullscreen ? fsTextareaRef.current : textareaRef.current;
            if (!textarea) return;

            const { selectionStart, selectionEnd, value } = textarea;
            const selection = value.substring(selectionStart, selectionEnd);

            const content = selection || defaultValue;
            const before = value.substring(0, selectionStart);
            const after = value.substring(selectionEnd);

            const newValue = before + prefix + content + suffix + after;
            updateMarkdown(newValue);

            setTimeout(() => {
                textarea.focus();
                if (selection) {
                    textarea.selectionStart = selectionStart;
                    textarea.selectionEnd = selectionStart + prefix.length + content.length + suffix.length;
                } else {
                    textarea.selectionStart = selectionStart + prefix.length;
                    textarea.selectionEnd = selectionStart + prefix.length + content.length;
                }
            }, 0);
        },
        [isFullscreen, updateMarkdown],
    );

    const applyEdit = useCallback(
        (textarea: HTMLTextAreaElement, edit: TextEdit) => {
            updateMarkdown(edit.value);
            setTimeout(() => {
                textarea.focus();
                textarea.setSelectionRange(edit.selectionStart, edit.selectionEnd);
            }, 0);
        },
        [updateMarkdown],
    );

    const insertLinePrefix = useCallback(
        (prefix: string) => {
            const textarea = isFullscreen ? fsTextareaRef.current : textareaRef.current;
            if (!textarea) return;
            applyEdit(textarea, prefixLines(textarea.value, textarea.selectionStart, textarea.selectionEnd, prefix));
        },
        [isFullscreen, applyEdit],
    );

    const transformText = useCallback(
        (fn: (text: string) => string) => {
            const textarea = isFullscreen ? fsTextareaRef.current : textareaRef.current;
            if (!textarea) return;

            const { selectionStart, selectionEnd, value } = textarea;
            const selection = value.substring(selectionStart, selectionEnd);

            if (selection) {
                const before = value.substring(0, selectionStart);
                const after = value.substring(selectionEnd);
                const transformed = fn(selection);
                updateMarkdown(before + transformed + after);

                setTimeout(() => {
                    textarea.focus();
                    textarea.selectionStart = selectionStart;
                    textarea.selectionEnd = selectionStart + transformed.length;
                }, 0);
            } else {
                updateMarkdown(fn(value));
            }
        },
        [isFullscreen, updateMarkdown],
    );

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        const textarea = e.currentTarget;
        const { selectionStart, selectionEnd, value } = textarea;

        const shortcut = e.ctrlKey || e.metaKey ? e.key.toLowerCase() : '';

        if (shortcut === 'z' || shortcut === 'y') {
            e.preventDefault();
            if (shortcut === 'y' || e.shiftKey) redo();
            else undo();
            return;
        }

        if (e.key === 'Tab') {
            e.preventDefault();

            if (!e.shiftKey && selectionStart === selectionEnd) {
                applyEdit(textarea, {
                    value: value.substring(0, selectionStart) + '  ' + value.substring(selectionEnd),
                    selectionStart: selectionStart + 2,
                    selectionEnd: selectionStart + 2,
                });
            } else {
                applyEdit(textarea, indentLines(value, selectionStart, selectionEnd, e.shiftKey));
            }
            return;
        }

        if (shortcut === 'b') {
            e.preventDefault();
            applyFormatting('**', '**', 'bold');
            return;
        }

        if (shortcut === 'i') {
            e.preventDefault();
            applyFormatting('*', '*', 'italic');
            return;
        }

        if (shortcut === 'k') {
            e.preventDefault();
            applyFormatting('[', '](url)', 'text');
            return;
        }

        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            const edit = continueList(value, selectionStart, selectionEnd);
            if (edit) {
                e.preventDefault();
                applyEdit(textarea, edit);
            }
        }
    };

    return (
        <>
            {isFullscreen && (
                <div className="fixed inset-0 z-50 bg-surface flex flex-col">
                    <MarkdownHeader
                        viewMode={viewMode}
                        setViewMode={setViewMode}
                        formattedWords={formattedWords}
                        formattedChars={formattedChars}
                        formattedLines={formattedLines}
                        onLoadSample={resetToSample}
                        isFullscreen={true}
                        setIsFullscreen={setIsFullscreen}
                        hideSampleButton={hideSampleButton}
                    />
                    {(viewMode === 'editor' || viewMode === 'split') && (
                        <Toolbar
                            undo={undo}
                            redo={redo}
                            canUndo={canUndo}
                            canRedo={canRedo}
                            applyFormatting={applyFormatting}
                            insertLinePrefix={insertLinePrefix}
                            clearAll={clearMarkdown}
                            transformText={transformText}
                        />
                    )}
                    <div
                        className={cn(
                            'grid gap-0 flex-1 overflow-hidden',
                            viewMode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1',
                        )}
                    >
                        {(viewMode === 'editor' || viewMode === 'split') && (
                            <EditorPanel
                                id="markdown-input-fs"
                                markdown={markdown}
                                onUpdate={updateMarkdown}
                                onKeyDown={handleKeyDown}
                                formattedChars={formattedChars}
                                onDownload={handleDownloadMarkdown}
                                heightClass="h-full"
                                textareaRef={fsTextareaRef}
                            />
                        )}
                        {(viewMode === 'preview' || viewMode === 'split') && (
                            <PreviewPanel
                                html={html}
                                markdown={markdown}
                                onDownload={handleDownloadHtml}
                                heightClass="h-full"
                            />
                        )}
                    </div>
                </div>
            )}

            <div className={cn(wrapperClass, isFullscreen && 'invisible')}>
                <div className={cn('panel overflow-hidden flex flex-col', heightClass)}>
                    <MarkdownHeader
                        viewMode={viewMode}
                        setViewMode={setViewMode}
                        formattedWords={formattedWords}
                        formattedChars={formattedChars}
                        formattedLines={formattedLines}
                        onLoadSample={resetToSample}
                        isFullscreen={false}
                        setIsFullscreen={setIsFullscreen}
                        hideSampleButton={hideSampleButton}
                    />
                    {(viewMode === 'editor' || viewMode === 'split') && (
                        <Toolbar
                            undo={undo}
                            redo={redo}
                            canUndo={canUndo}
                            canRedo={canRedo}
                            applyFormatting={applyFormatting}
                            insertLinePrefix={insertLinePrefix}
                            clearAll={clearMarkdown}
                            transformText={transformText}
                        />
                    )}
                    <div
                        className={cn(
                            'grid gap-0 flex-1 overflow-hidden',
                            viewMode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1',
                        )}
                    >
                        {(viewMode === 'editor' || viewMode === 'split') && (
                            <EditorPanel
                                id="markdown-input"
                                markdown={markdown}
                                onUpdate={updateMarkdown}
                                onKeyDown={handleKeyDown}
                                formattedChars={formattedChars}
                                onDownload={handleDownloadMarkdown}
                                heightClass="h-full min-h-[250px]"
                                textareaRef={textareaRef}
                            />
                        )}
                        {(viewMode === 'preview' || viewMode === 'split') && (
                            <PreviewPanel
                                html={html}
                                markdown={markdown}
                                onDownload={handleDownloadHtml}
                                heightClass="h-full min-h-[250px] max-h-[60vh] lg:max-h-none"
                            />
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
