import { useCallback, useMemo, useState } from 'react';
import { BoardPage } from '../lib/board';
import { History, commit, createHistory, redo as redoStep, undo as undoStep } from '../lib/history';

/** Pages on the board with undo and redo, plus the selection, focus and a status line. */
export function useBoard() {
    const [history, setHistory] = useState<History<BoardPage[]>>(() => createHistory([]));
    const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set());
    const [anchor, setAnchor] = useState<string | null>(null);
    const [focusId, setFocusId] = useState<string | null>(null);
    const [status, setStatus] = useState('');

    const pages = history.present;

    /** Applies one board change as one undo step and says what happened. */
    const change = useCallback((next: BoardPage[], message: string, select?: Iterable<string>) => {
        setHistory((current) => commit(current, next));
        if (select) setSelected(new Set(select));
        setStatus(`${message}. Undo with Ctrl+Z`);
    }, []);

    /** Like `change`, but computes the next board from the latest one, for async callers. */
    const update = useCallback((next: (current: BoardPage[]) => BoardPage[], message: string) => {
        setHistory((current) => commit(current, next(current.present)));
        setStatus(message);
    }, []);

    const keepExisting = useCallback((board: BoardPage[]) => {
        const ids = new Set(board.map((page) => page.id));
        setSelected((current) => new Set([...current].filter((id) => ids.has(id))));
    }, []);

    const undo = useCallback(() => {
        if (history.past.length === 0) return;
        const next = undoStep(history);
        setHistory(next);
        keepExisting(next.present);
        setStatus('Undone');
    }, [history, keepExisting]);

    const redo = useCallback(() => {
        if (history.future.length === 0) return;
        const next = redoStep(history);
        setHistory(next);
        keepExisting(next.present);
        setStatus('Redone');
    }, [history, keepExisting]);

    /** Starts over with `next` as the only state, for opening the first files or clearing. */
    const replace = useCallback((next: BoardPage[]) => {
        setHistory(createHistory(next));
        setSelected(new Set());
        setAnchor(null);
        setFocusId(next[0]?.id ?? null);
    }, []);

    const select = useCallback((ids: Iterable<string>, message?: string) => {
        setSelected(new Set(ids));
        if (message) setStatus(message);
    }, []);

    /** Adds or removes one page from the selection and makes it the anchor for Shift ranges. */
    const toggle = useCallback((id: string) => {
        setSelected((current) => {
            const next = new Set(current);
            if (!next.delete(id)) next.add(id);
            return next;
        });
        setAnchor(id);
    }, []);

    const focusIndex = useMemo(() => pages.findIndex((page) => page.id === focusId), [pages, focusId]);

    return {
        pages,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        change,
        update,
        undo,
        redo,
        replace,
        selected,
        select,
        toggle,
        anchor,
        setAnchor,
        focusId: focusIndex >= 0 ? focusId : (pages[0]?.id ?? null),
        setFocusId,
        status,
        setStatus,
    };
}
