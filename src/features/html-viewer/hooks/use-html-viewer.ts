'use client';

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import type { CodeFile, FileType, HtmlViewerState, PreviewLayout, ViewMode } from '../types';
import { buildMultiFileDoc, restoreState } from '../lib/preview-document';

const STORAGE_KEY = 'html-viewer-state';

const DEFAULT_SINGLE_FILE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My Page</title>
  <style>
    body {
      font-family: sans-serif;
      max-width: 640px;
      margin: 2rem auto;
      padding: 0 1rem;
      color: #333;
    }
    h1 { color: #0ea5e9; }
    button {
      background: #0ea5e9;
      color: white;
      border: none;
      padding: 0.5rem 1.25rem;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.875rem;
    }
    button:hover { background: #0284c7; }
  </style>
</head>
<body>
  <h1>Hello, World!</h1>
  <p>Edit this HTML to see changes in the preview.</p>
  <button onclick="greet()">Click me!</button>

  <script>
    function greet() {
      alert('Hello from JavaScript!');
    }
  </script>
</body>
</html>`;

const DEFAULT_FILES: CodeFile[] = [
    {
        id: 'default-html',
        name: 'index.html',
        type: 'html',
        content: `<h1>Hello, World!</h1>\n<p>Edit this HTML to see changes in the preview.</p>\n<button onclick="greet()">Click me!</button>`,
    },
    {
        id: 'default-css',
        name: 'styles.css',
        type: 'css',
        content: `body {\n  font-family: sans-serif;\n  max-width: 640px;\n  margin: 2rem auto;\n  padding: 0 1rem;\n  color: #333;\n}\n\nh1 {\n  color: #0ea5e9;\n}\n\nbutton {\n  background: #0ea5e9;\n  color: white;\n  border: none;\n  padding: 0.5rem 1.25rem;\n  border-radius: 6px;\n  cursor: pointer;\n  font-size: 0.875rem;\n}\n\nbutton:hover {\n  background: #0284c7;\n}`,
    },
    {
        id: 'default-js',
        name: 'script.js',
        type: 'js',
        content: `function greet() {\n  alert('Hello from JavaScript!');\n}`,
    },
];

const DEFAULT_STATE: HtmlViewerState = {
    viewMode: 'multi',
    activeFileId: 'default-html',
    files: DEFAULT_FILES,
    singleFileContent: DEFAULT_SINGLE_FILE,
    previewLayout: 'horizontal',
    autoRefresh: true,
};

export function useHtmlViewer() {
    const [state, setState] = useState<HtmlViewerState>(DEFAULT_STATE);
    // Set once saved work has been read, so the defaults never overwrite it.
    const [loaded, setLoaded] = useState(false);
    const [preview, setPreview] = useState({ doc: '', version: 0 });
    const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
    const previewBuiltRef = useRef(false);

    // Load from localStorage on mount
    useEffect(() => {
        const timer = setTimeout(() => {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved) setState(restoreState(JSON.parse(saved), DEFAULT_STATE));
            } catch {
                // Unavailable or corrupt storage: keep the defaults.
            }
            setLoaded(true);
        });
        return () => clearTimeout(timer);
    }, []);

    // Persist state to localStorage whenever it changes
    useEffect(() => {
        if (!loaded) return;
        try {
            // The untouched sample is not the visitor's work, so it is not kept as a draft.
            if (state === DEFAULT_STATE) localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
            // Storage full or blocked: editing keeps working without persistence.
        }
    }, [state, loaded]);

    const source = useMemo(
        () => (state.viewMode === 'single' ? state.singleFileContent : buildMultiFileDoc(state.files)),
        [state.viewMode, state.singleFileContent, state.files],
    );

    // Debounced live preview; in manual mode only the first render is automatic.
    useEffect(() => {
        if (!loaded || (!state.autoRefresh && previewBuiltRef.current)) return;
        const timer = setTimeout(() => {
            previewBuiltRef.current = true;
            setPreview((prev) => ({ ...prev, doc: source }));
        }, 300);
        return () => clearTimeout(timer);
    }, [source, state.autoRefresh, loaded]);

    // Bumping the version reloads the frame even when the code is unchanged.
    const manualRefresh = useCallback(() => {
        setPreview((prev) => ({ doc: source, version: prev.version + 1 }));
    }, [source]);

    const setViewMode = useCallback((viewMode: ViewMode) => {
        setState((prev) => ({ ...prev, viewMode }));
    }, []);

    const setPreviewLayout = useCallback((previewLayout: PreviewLayout) => {
        setState((prev) => ({ ...prev, previewLayout }));
    }, []);

    const setAutoRefresh = useCallback((autoRefresh: boolean) => {
        setState((prev) => ({ ...prev, autoRefresh }));
    }, []);

    const setSingleFileContent = useCallback((content: string) => {
        setState((prev) => ({ ...prev, singleFileContent: content }));
    }, []);

    const setActiveFile = useCallback((id: string) => {
        setState((prev) => ({ ...prev, activeFileId: id }));
    }, []);

    const updateFileContent = useCallback((id: string, content: string) => {
        setState((prev) => ({
            ...prev,
            files: prev.files.map((f) => (f.id === id ? { ...f, content } : f)),
        }));
    }, []);

    const addFile = useCallback((type: FileType) => {
        const ext = type === 'html' ? 'html' : type === 'css' ? 'css' : 'js';

        setState((prev) => {
            // Keep IDs unique even when users add multiple files quickly.
            let id = `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
            while (prev.files.some((f) => f.id === id)) {
                id = `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
            }

            let fileNumber = prev.files.filter((f) => f.type === type).length + 1;
            let name = `file-${fileNumber}.${ext}`;
            while (prev.files.some((f) => f.name === name)) {
                fileNumber += 1;
                name = `file-${fileNumber}.${ext}`;
            }

            const newFile: CodeFile = { id, name, type, content: '' };
            return {
                ...prev,
                files: [...prev.files, newFile],
                activeFileId: id,
            };
        });
    }, []);

    const deleteFile = useCallback((id: string) => {
        setState((prev) => {
            const newFiles = prev.files.filter((f) => f.id !== id);
            if (newFiles.length === 0) return prev;
            const newActiveId = prev.activeFileId === id ? newFiles[newFiles.length - 1].id : prev.activeFileId;
            return { ...prev, files: newFiles, activeFileId: newActiveId };
        });
    }, []);

    const renameFile = useCallback((id: string, name: string) => {
        setState((prev) => ({
            ...prev,
            files: prev.files.map((f) => (f.id === id ? { ...f, name } : f)),
        }));
    }, []);

    const resetToDefault = useCallback(() => {
        setState(DEFAULT_STATE);
    }, []);

    const activeFile = useMemo(
        () => state.files.find((f) => f.id === state.activeFileId) ?? state.files[0] ?? null,
        [state.files, state.activeFileId],
    );

    return {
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
    };
}
