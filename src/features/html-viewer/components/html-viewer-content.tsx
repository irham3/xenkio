'use client';

import { useState, useRef, useCallback, useEffect, useId, type ChangeEvent, type KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { Choices, Leaf } from '@/components/tools/spread';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { useHtmlViewer } from '../hooks/use-html-viewer';
import type { FileType } from '../types';

const FILE_TYPE_PLACEHOLDER: Record<FileType, string> = {
    html: '<h1>Hello World</h1>\n<p>Your HTML here...</p>',
    css: 'body {\n  color: #333;\n}',
    js: 'console.log("Hello!");',
};

const FILE_TYPES: FileType[] = ['html', 'css', 'js'];

const FILE_TYPE_LABELS: Record<FileType, string> = {
    html: 'HTML',
    css: 'CSS',
    js: 'JavaScript',
};

export function HtmlViewerContent() {
    const {
        state,
        preview,
        source,
        activeFile,
        renamingFileId,
        setRenamingFileId,
        setViewMode,
        setPreviewLayout,
        setAutoRefresh,
        setSingleFileContent,
        setActiveFile,
        updateFileContent,
        addFile,
        deleteFile,
        renameFile,
        manualRefresh,
        resetToDefault,
    } = useHtmlViewer();

    const [renameValue, setRenameValue] = useState('');
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const choiceName = useId();
    const pendingCursorRef = useRef<number | null>(null);

    // Restore cursor position after React re-render (for Tab key handling)
    useEffect(() => {
        if (pendingCursorRef.current !== null && textareaRef.current) {
            textareaRef.current.selectionStart = pendingCursorRef.current;
            textareaRef.current.selectionEnd = pendingCursorRef.current;
            pendingCursorRef.current = null;
        }
    });

    const handleRenameStart = useCallback(
        (id: string, currentName: string) => {
            setRenamingFileId(id);
            setRenameValue(currentName);
        },
        [setRenamingFileId],
    );

    const handleRenameConfirm = useCallback(
        (id: string) => {
            if (renameValue.trim()) {
                renameFile(id, renameValue.trim());
            }
            setRenamingFileId(null);
        },
        [renameValue, renameFile, setRenamingFileId],
    );

    const handleRenameKeyDown = useCallback(
        (e: KeyboardEvent<HTMLInputElement>, id: string) => {
            if (e.key === 'Enter') handleRenameConfirm(id);
            if (e.key === 'Escape') setRenamingFileId(null);
        },
        [handleRenameConfirm, setRenamingFileId],
    );

    const handleEditorKeyDown = useCallback(
        (e: KeyboardEvent<HTMLTextAreaElement>) => {
            // Shift+Tab is left alone so keyboard users can leave the editor.
            if (e.key === 'Tab' && !e.shiftKey) {
                e.preventDefault();
                const ta = e.currentTarget;
                const start = ta.selectionStart;
                const end = ta.selectionEnd;
                const val = ta.value;
                const newVal = val.substring(0, start) + '  ' + val.substring(end);
                pendingCursorRef.current = start + 2;
                if (state.viewMode === 'single') {
                    setSingleFileContent(newVal);
                } else if (activeFile) {
                    updateFileContent(activeFile.id, newVal);
                }
            }
        },
        [state.viewMode, activeFile, setSingleFileContent, updateFileContent],
    );

    const handleEditorChange = useCallback(
        (value: string) => {
            if (state.viewMode === 'single') {
                setSingleFileContent(value);
            } else if (activeFile) {
                updateFileContent(activeFile.id, value);
            }
        },
        [state.viewMode, activeFile, setSingleFileContent, updateFileContent],
    );

    const handleReset = useCallback(() => {
        if (showResetConfirm) {
            resetToDefault();
            setShowResetConfirm(false);
        } else {
            setShowResetConfirm(true);
            setTimeout(() => setShowResetConfirm(false), 3000);
        }
    }, [showResetConfirm, resetToDefault]);

    const handleOpenFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
            handleEditorChange(await file.text());
        } catch {
            toast.error('Could not read the file');
        }
    };

    const handleDownload = () => {
        const url = URL.createObjectURL(new Blob([source], { type: 'text/html' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'page.html';
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleDeleteFile = (id: string, name: string, content: string) => {
        if (!content.trim() || window.confirm(`Delete ${name}? Its code cannot be recovered.`)) {
            deleteFile(id);
        }
    };

    const isHorizontal = state.previewLayout === 'horizontal';
    const isMulti = state.viewMode === 'multi';
    const editorValue = isMulti ? (activeFile?.content ?? '') : state.singleFileContent;

    return (
        <div className="spread">
            <div className="spread-bar">
                <Choices
                    legend="Files"
                    name={`${choiceName}-files`}
                    value={state.viewMode}
                    options={[
                        { value: 'single', label: 'Single file' },
                        { value: 'multi', label: 'Multi file' },
                    ]}
                    onChange={setViewMode}
                />
                <Choices
                    legend="Layout"
                    name={`${choiceName}-layout`}
                    value={state.previewLayout}
                    options={[
                        { value: 'horizontal', label: 'Side by side' },
                        { value: 'vertical', label: 'Stacked' },
                    ]}
                    onChange={setPreviewLayout}
                />
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                    <Switch checked={state.autoRefresh} onCheckedChange={setAutoRefresh} />
                    Live preview
                </label>
            </div>

            <div className={cn(isHorizontal && 'spread-pages')}>
                <Leaf
                    title="Code"
                    actions={
                        <>
                            <label className="link-action cursor-pointer focus-within:outline-2 focus-within:outline-primary">
                                Open file
                                <input
                                    type="file"
                                    accept=".html,.htm,.css,.js,.svg,.txt"
                                    onChange={handleOpenFile}
                                    className="sr-only"
                                />
                            </label>
                            <button type="button" onClick={handleDownload} className="link-action">
                                Download page.html
                            </button>
                            <button type="button" onClick={handleReset} className="link-action">
                                {showResetConfirm ? 'Click again to reset' : 'Reset to sample'}
                            </button>
                        </>
                    }
                    foot={
                        <p>
                            Tab inserts 2 spaces, Shift+Tab leaves the editor
                            {isMulti && '. CSS and JavaScript files are added to the HTML preview'}
                        </p>
                    }
                >
                    {isMulti && (
                        <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-x-5">
                                {state.files.map((file) =>
                                    renamingFileId === file.id ? (
                                        <input
                                            key={file.id}
                                            type="text"
                                            aria-label="File name"
                                            value={renameValue}
                                            onChange={(e) => setRenameValue(e.target.value)}
                                            onKeyDown={(e) => handleRenameKeyDown(e, file.id)}
                                            onBlur={() => handleRenameConfirm(file.id)}
                                            className="field w-40 font-mono"
                                            autoFocus
                                        />
                                    ) : (
                                        <button
                                            key={file.id}
                                            type="button"
                                            data-idle=""
                                            aria-pressed={state.activeFileId === file.id}
                                            onClick={() => setActiveFile(file.id)}
                                            onDoubleClick={() => handleRenameStart(file.id, file.name)}
                                            className={cn(
                                                'min-h-11 cursor-pointer border-b-2 font-mono',
                                                state.activeFileId === file.id
                                                    ? 'border-ink font-semibold text-ink'
                                                    : 'border-transparent text-gray-600',
                                            )}
                                        >
                                            {file.name}
                                        </button>
                                    ),
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4">
                                {activeFile && (
                                    <button
                                        type="button"
                                        data-idle=""
                                        onClick={() => handleRenameStart(activeFile.id, activeFile.name)}
                                        className="link-action"
                                    >
                                        Rename
                                    </button>
                                )}
                                {activeFile && state.files.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDeleteFile(activeFile.id, activeFile.name, activeFile.content)
                                        }
                                        className="link-action"
                                    >
                                        Delete
                                    </button>
                                )}
                                <span className="ml-auto text-gray-600">Add file</span>
                                {FILE_TYPES.map((type) => (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() => addFile(type)}
                                        className="link-action"
                                    >
                                        {FILE_TYPE_LABELS[type]}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    <textarea
                        ref={textareaRef}
                        aria-label={isMulti ? (activeFile?.name ?? 'Code') : 'Code'}
                        value={editorValue}
                        onChange={(e) => handleEditorChange(e.target.value)}
                        onKeyDown={handleEditorKeyDown}
                        spellCheck={false}
                        className="ruled min-h-96"
                        placeholder={
                            !isMulti
                                ? '<!DOCTYPE html>\n<html>\n  ...\n</html>'
                                : activeFile
                                  ? FILE_TYPE_PLACEHOLDER[activeFile.type]
                                  : ''
                        }
                    />
                </Leaf>

                <Leaf
                    title="Preview"
                    actions={
                        <button type="button" data-idle="" onClick={manualRefresh} className="link-action">
                            Refresh preview
                        </button>
                    }
                >
                    {/* Never add allow-same-origin: the code must not reach this site's data. */}
                    <iframe
                        key={preview.version}
                        srcDoc={preview.doc}
                        sandbox="allow-scripts allow-modals allow-forms"
                        className="theme-fixed min-h-96 w-full flex-1 border-0 bg-white shadow-[0_6px_16px_var(--color-shade)]"
                        title="HTML Preview"
                    />
                </Leaf>
            </div>
        </div>
    );
}
