'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { LinkShortenerState, ShortenedLink } from '../types';
import { validateAlias, validateDestination, parseHistory } from '../lib/link-shortener-utils';
import { createLink, deleteLink, fetchLink, updateLink } from '../lib/links-api';

const HISTORY_KEY = 'link-shortener-links';
const MAX_HISTORY = 50;

type Action =
    | { type: 'SET_URL'; payload: string }
    | { type: 'SET_ALIAS'; payload: string }
    | { type: 'SET_TOKEN'; payload: string | null }
    | { type: 'SHORTEN_START' }
    | { type: 'SHORTEN_SUCCESS'; payload: ShortenedLink }
    | { type: 'SHORTEN_ERROR'; payload: string }
    | { type: 'RESET_FORM' }
    | { type: 'ADD_LINK'; payload: ShortenedLink }
    | { type: 'UPDATE_LINK'; payload: { id: string; originalUrl: string } }
    | { type: 'REMOVE_LINK'; payload: string }
    | { type: 'CLEAR_HISTORY' }
    | { type: 'LOAD_HISTORY'; payload: ShortenedLink[] };

function reducer(state: LinkShortenerState, action: Action): LinkShortenerState {
    switch (action.type) {
        case 'SET_URL':
            return { ...state, url: action.payload, error: null, result: null };
        case 'SET_ALIAS':
            return { ...state, alias: action.payload, error: null };
        case 'SET_TOKEN':
            return { ...state, turnstileToken: action.payload };
        case 'SHORTEN_START':
            return { ...state, status: 'loading', error: null, result: null };
        case 'SHORTEN_SUCCESS':
            return {
                ...state,
                status: 'success',
                result: action.payload,
                history: [action.payload, ...state.history].slice(0, MAX_HISTORY),
                alias: '',
                turnstileToken: null,
                turnstileResetKey: state.turnstileResetKey + 1,
            };
        case 'SHORTEN_ERROR':
            return {
                ...state,
                status: 'error',
                error: action.payload,
                turnstileToken: null,
                turnstileResetKey: state.turnstileResetKey + 1,
            };
        case 'RESET_FORM':
            return { ...state, url: '', alias: '', status: 'idle', error: null, result: null };
        case 'ADD_LINK':
            return {
                ...state,
                history: [action.payload, ...state.history.filter((item) => item.alias !== action.payload.alias)].slice(
                    0,
                    MAX_HISTORY,
                ),
            };
        case 'UPDATE_LINK':
            return {
                ...state,
                history: state.history.map((item) =>
                    item.id === action.payload.id ? { ...item, originalUrl: action.payload.originalUrl } : item,
                ),
            };
        case 'REMOVE_LINK':
            return { ...state, history: state.history.filter((item) => item.id !== action.payload) };
        case 'CLEAR_HISTORY':
            return { ...state, history: [] };
        case 'LOAD_HISTORY':
            return { ...state, history: action.payload, historyLoaded: true };
    }
}

const initialState: LinkShortenerState = {
    url: '',
    alias: '',
    status: 'idle',
    error: null,
    result: null,
    history: [],
    historyLoaded: false,
    turnstileToken: null,
    turnstileResetKey: 0,
};

function messageOf(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
}

export function useLinkShortener() {
    const [state, dispatch] = useReducer(reducer, initialState);
    const abortRef = useRef<AbortController | null>(null);
    const historyRef = useRef<ShortenedLink[]>([]);

    useEffect(() => {
        historyRef.current = state.history;
    }, [state.history]);

    useEffect(() => {
        let stored: string | null = null;
        try {
            stored = localStorage.getItem(HISTORY_KEY);
        } catch {
            // Storage blocked: links stay in memory only, so edit keys are lost on reload.
        }
        dispatch({ type: 'LOAD_HISTORY', payload: parseHistory(stored) });
        return () => abortRef.current?.abort();
    }, []);

    useEffect(() => {
        if (!state.historyLoaded) return;
        try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
        } catch {
            // Storage blocked or full: links stay in memory only.
        }
    }, [state.history, state.historyLoaded]);

    const setUrl = useCallback((url: string) => dispatch({ type: 'SET_URL', payload: url }), []);
    const setAlias = useCallback((alias: string) => dispatch({ type: 'SET_ALIAS', payload: alias }), []);
    const setToken = useCallback((token: string | null) => dispatch({ type: 'SET_TOKEN', payload: token }), []);
    const resetForm = useCallback(() => dispatch({ type: 'RESET_FORM' }), []);
    const removeFromList = useCallback((id: string) => dispatch({ type: 'REMOVE_LINK', payload: id }), []);
    const clearHistory = useCallback(() => dispatch({ type: 'CLEAR_HISTORY' }), []);

    const shorten = useCallback(async () => {
        if (state.status === 'loading') return;
        const url = state.url.trim();
        const alias = state.alias.trim();

        const urlCheck = validateDestination(url);
        if (!urlCheck.ok) {
            dispatch({ type: 'SHORTEN_ERROR', payload: urlCheck.reason });
            return;
        }
        if (alias) {
            const aliasCheck = validateAlias(alias);
            if (!aliasCheck.ok) {
                dispatch({ type: 'SHORTEN_ERROR', payload: aliasCheck.reason });
                return;
            }
        }
        if (!state.turnstileToken) {
            dispatch({ type: 'SHORTEN_ERROR', payload: 'Finish the human check first.' });
            return;
        }

        dispatch({ type: 'SHORTEN_START' });
        const controller = new AbortController();
        abortRef.current = controller;

        try {
            const created = await createLink(url, alias, state.turnstileToken, controller.signal);
            if (controller.signal.aborted) return;
            dispatch({
                type: 'SHORTEN_SUCCESS',
                payload: { id: crypto.randomUUID(), originalUrl: url, createdAt: Date.now(), ...created },
            });
        } catch (err) {
            if (controller.signal.aborted) return;
            dispatch({ type: 'SHORTEN_ERROR', payload: messageOf(err, 'Shortening failed. Please try again.') });
        }
    }, [state.status, state.url, state.alias, state.turnstileToken]);

    /** Returns an error message, or null when the destination changed. */
    const editLink = useCallback(async (id: string, newUrl: string): Promise<string | null> => {
        const link = historyRef.current.find((item) => item.id === id);
        if (!link) return 'This link is no longer in your list.';
        const check = validateDestination(newUrl);
        if (!check.ok) return check.reason;
        try {
            await updateLink(link.alias, link.manageToken, newUrl);
            dispatch({ type: 'UPDATE_LINK', payload: { id, originalUrl: newUrl } });
            return null;
        } catch (err) {
            return messageOf(err, 'Could not save the change.');
        }
    }, []);

    /** Returns an error message, or null when the link is deleted and gone from the list. */
    const deleteRemote = useCallback(async (id: string): Promise<string | null> => {
        const link = historyRef.current.find((item) => item.id === id);
        if (!link) return null;
        try {
            await deleteLink(link.alias, link.manageToken);
            dispatch({ type: 'REMOVE_LINK', payload: id });
            return null;
        } catch (err) {
            return messageOf(err, 'Could not delete the link.');
        }
    }, []);

    /** Adds an existing link to this browser's list when the alias and edit key match. */
    const importLink = useCallback(async (alias: string, token: string): Promise<string | null> => {
        const trimmedAlias = alias.trim();
        const trimmedToken = token.trim();
        if (!trimmedAlias || !trimmedToken) return 'Enter the alias and its edit key.';
        try {
            const remote = await fetchLink(trimmedAlias, trimmedToken);
            dispatch({
                type: 'ADD_LINK',
                payload: {
                    id: crypto.randomUUID(),
                    alias: remote.alias,
                    originalUrl: remote.url,
                    shortUrl: `${window.location.origin}/s/${encodeURIComponent(remote.alias)}`,
                    manageToken: trimmedToken,
                    createdAt: Date.now(),
                },
            });
            return null;
        } catch (err) {
            return messageOf(err, 'Could not load the link.');
        }
    }, []);

    return {
        state,
        setUrl,
        setAlias,
        setToken,
        shorten,
        resetForm,
        editLink,
        deleteRemote,
        importLink,
        removeFromList,
        clearHistory,
    };
}
