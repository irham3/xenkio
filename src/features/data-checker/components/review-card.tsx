'use client';

import { Fragment, useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { formatWarning } from '../lib/review';
import type { DataRow, DataCheckerStats } from '../types';
import { CheckCircle, XCircle, CaretLeft, CaretRight, Pencil } from '@phosphor-icons/react/dist/ssr';

interface ReviewCardProps {
    currentRow: DataRow | null;
    nextRow: DataRow | null;
    currentIndex: number;
    stats: DataCheckerStats;
    onMarkValid: () => void;
    onMarkInvalid: (comment: string) => void;
    onGoToNext: () => void;
    onGoToPrev: () => void;
    onGoToNextUnchecked: () => void;
    headers: string[] | null;
    onUpdateValue: (value: string, cells?: string[]) => void;
    onUndo: () => void;
    canUndo: boolean;
    onMarkRemainingAsValid: () => void;
}

const QUICK_TAGS = ['Typo', 'Invalid Format', 'Empty Field', 'Wrong Category', 'Duplicate', 'Incomplete'];

function playTone(from: number, to: number, volume: number, seconds: number) {
    try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(from, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + seconds / 3);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
        // Browsers cap the number of open audio contexts.
        osc.onended = () => void ctx.close();
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + seconds);
    } catch {
        // Silently ignore if Web Audio API is not available
    }
}

const playSuccessSound = () => playTone(440, 480, 0.12, 0.25);
const playErrorSound = () => playTone(300, 180, 0.1, 0.1);

export function ReviewCard({
    currentRow,
    nextRow,
    currentIndex,
    stats,
    onMarkValid,
    onMarkInvalid,
    onGoToNext,
    onGoToPrev,
    onGoToNextUnchecked,
    headers,
    onUpdateValue,
    onUndo,
    canUndo,
    onMarkRemainingAsValid,
}: ReviewCardProps) {
    const [commentText, setCommentText] = useState('');
    const [isCommentMode, setIsCommentMode] = useState(false);
    const commentInputRef = useRef<HTMLTextAreaElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const editInputRef = useRef<HTMLInputElement>(null);

    const [isEditingValue, setIsEditingValue] = useState(false);
    const [draft, setDraft] = useState<string[]>([]);

    // Focus card or comment input based on mode. The parent remounts this card for every row.
    useEffect(() => {
        if (isCommentMode) commentInputRef.current?.focus();
        else if (isEditingValue) editInputRef.current?.focus();
        else cardRef.current?.focus({ preventScroll: true });
    }, [isCommentMode, isEditingValue]);

    const handleStartEditing = useCallback(() => {
        if (!currentRow) return;
        setDraft(currentRow.cells ?? [currentRow.value]);
        setIsEditingValue(true);
    }, [currentRow]);

    const handleMarkValid = useCallback(() => {
        playSuccessSound();
        onMarkValid();
    }, [onMarkValid]);

    const handleSaveEdit = useCallback(() => {
        const cells = draft.map((cell) => cell.trim());
        const value = cells.filter(Boolean).join(' | ');
        if (value && value !== currentRow?.value) {
            onUpdateValue(value, currentRow?.cells ? cells : undefined);
        }
        setIsEditingValue(false);
    }, [draft, currentRow, onUpdateValue]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (isCommentMode || isEditingValue) return; // Let inputs handle their own keys

            const key = e.key.toLowerCase();
            const hasCommand = e.ctrlKey || e.metaKey;
            const run = (action: () => void) => {
                e.preventDefault();
                action();
            };

            if (hasCommand && key === 'z') {
                if (canUndo) run(onUndo);
                return;
            }
            if (hasCommand && e.shiftKey && key === 'enter') {
                run(onMarkRemainingAsValid);
                return;
            }
            if (hasCommand || e.altKey) return; // leave browser shortcuts alone

            if (key === 'enter' || key === ' ') {
                // A focused button handles its own activation.
                if (!(e.target instanceof HTMLButtonElement)) run(handleMarkValid);
            } else if (key === 'v') run(handleMarkValid);
            else if (key === 'x') run(() => setIsCommentMode(true));
            else if (key === 'arrowright' || key === 'j') run(onGoToNext);
            else if (key === 'arrowleft' || key === 'k') run(onGoToPrev);
            else if (key === 'n') run(onGoToNextUnchecked);
            else if (key === 'e') run(handleStartEditing);
        },
        [
            isCommentMode,
            isEditingValue,
            handleMarkValid,
            onGoToNext,
            onGoToPrev,
            onGoToNextUnchecked,
            handleStartEditing,
            onUndo,
            canUndo,
            onMarkRemainingAsValid,
        ],
    );

    const handleInvalidSubmit = useCallback(() => {
        playErrorSound();
        onMarkInvalid(commentText);
        setCommentText('');
        setIsCommentMode(false);
    }, [commentText, onMarkInvalid]);

    const handleCommentKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleInvalidSubmit();
            }
            if (e.key === 'Escape') {
                setIsCommentMode(false);
                setCommentText('');
                cardRef.current?.focus();
            }
        },
        [handleInvalidSubmit],
    );

    const handleEditKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveEdit();
            }
            if (e.key === 'Escape') {
                setIsEditingValue(false);
            }
        },
        [handleSaveEdit],
    );

    const patternWarning = currentRow ? formatWarning(currentRow.value) : null;

    if (!currentRow) {
        return <p className="py-6 text-gray-600">All items reviewed</p>;
    }

    const isFirst = currentIndex === 0;
    const isLast = currentIndex === stats.total - 1;
    const slow = (currentRow.timeSpentMs || 0) > 15000;

    return (
        <div ref={cardRef} tabIndex={0} onKeyDown={handleKeyDown} className="space-y-5 outline-none">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <button
                    type="button"
                    onClick={onGoToPrev}
                    disabled={isFirst}
                    aria-label="Previous item"
                    className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep disabled:opacity-30"
                >
                    <CaretLeft className="size-5" weight="bold" />
                </button>
                <span className="font-semibold whitespace-nowrap text-ink tabular-nums">
                    {currentIndex + 1} of {stats.total}
                </span>
                <button
                    type="button"
                    onClick={onGoToNext}
                    disabled={isLast}
                    aria-label="Next item"
                    className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep disabled:opacity-30"
                >
                    <CaretRight className="size-5" weight="bold" />
                </button>
                <span className={cn('tabular-nums', slow ? 'font-semibold text-error-600' : 'text-gray-600')}>
                    {(Math.floor((currentRow.timeSpentMs || 0) / 100) / 10).toFixed(1)}s on this item
                </span>
                {stats.unchecked > 0 && (
                    <button type="button" onClick={onGoToNextUnchecked} className="link-action">
                        Next unchecked
                    </button>
                )}
                {canUndo && (
                    <button type="button" onClick={onUndo} className="link-action" title="Undo (Ctrl+Z)">
                        Undo
                    </button>
                )}
            </div>

            {/* The record on its slip, stamped once it has been judged. */}
            <div className="theme-fixed relative max-w-2xl bg-[#fffdf6] px-5 pt-14 pb-7 text-[#0a1a2a] shadow-lg sm:px-8">
                {currentRow.status !== 'unchecked' && (
                    <p
                        className={cn(
                            'absolute top-3 left-4 -rotate-6 rounded-lg border-[3px] border-double border-current px-3 py-0.5 text-xl font-bold',
                            currentRow.status === 'valid' ? 'text-[#17663a]' : 'text-[#a8261b]',
                        )}
                    >
                        {currentRow.status === 'valid' ? 'Valid' : 'Invalid'}
                    </p>
                )}
                {isEditingValue ? (
                    <div className="flex flex-col gap-3">
                        {draft.map((cell, i) => (
                            <label key={i} className="flex flex-col gap-1">
                                <span className={cn('font-medium', !currentRow.cells && 'sr-only')}>
                                    {currentRow.cells ? headers?.[i] : 'Item value'}
                                </span>
                                <input
                                    ref={i === 0 ? editInputRef : undefined}
                                    type="text"
                                    value={cell}
                                    onChange={(e) => setDraft(draft.map((old, j) => (j === i ? e.target.value : old)))}
                                    onKeyDown={handleEditKeyDown}
                                    className="min-h-11 w-full border-b-[3px] border-[#0a1a2a] bg-[#ffe08a] px-2 text-lg font-semibold"
                                />
                            </label>
                        ))}
                        <div className="flex gap-4">
                            <button
                                type="button"
                                onClick={handleSaveEdit}
                                className="min-h-11 rounded-full bg-[#0a1a2a] px-5 font-semibold text-white"
                            >
                                Save changes
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsEditingValue(false)}
                                className="min-h-11 font-semibold underline underline-offset-4"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {currentRow.cells ? (
                            <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,12rem)_1fr]">
                                {currentRow.cells.map((cell, i) => (
                                    <Fragment key={i}>
                                        <dt className="wrap-break-word text-[#3f4650]">{headers?.[i]}</dt>
                                        <dd className="text-lg font-semibold wrap-break-word whitespace-pre-wrap">
                                            {cell || <span className="font-normal text-[#4b5563]">Empty</span>}
                                        </dd>
                                    </Fragment>
                                ))}
                            </dl>
                        ) : (
                            <p className="text-2xl leading-relaxed font-semibold wrap-break-word md:text-3xl">
                                {currentRow.value}
                            </p>
                        )}
                        <button
                            type="button"
                            onClick={handleStartEditing}
                            className="absolute top-2 right-2 flex size-11 items-center justify-center rounded-full hover:bg-[#f0ead8]"
                            title="Edit value"
                            aria-label="Edit value"
                        >
                            <Pencil className="size-5" weight="bold" />
                        </button>
                    </>
                )}
                {patternWarning && !isEditingValue && (
                    <p className="mt-4 bg-[#ffe08a] px-3 py-2 font-medium">{patternWarning}</p>
                )}
                {currentRow.comment && !isEditingValue && (
                    <p className="mt-4 font-medium text-[#a8261b]">{currentRow.comment}</p>
                )}
            </div>

            {!isCommentMode ? (
                <div className="flex max-w-2xl flex-wrap gap-3">
                    <button type="button" onClick={handleMarkValid} className="btn-primary flex-1 text-lg">
                        <CheckCircle aria-hidden="true" className="size-5" weight="bold" />
                        Valid
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsCommentMode(true)}
                        className="btn-secondary flex-1 text-lg text-error-600"
                    >
                        <XCircle aria-hidden="true" className="size-5" weight="bold" />
                        Invalid: add comment
                    </button>
                </div>
            ) : (
                <div className="max-w-2xl space-y-3">
                    <textarea
                        ref={commentInputRef}
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={handleCommentKeyDown}
                        aria-label="Comment"
                        placeholder="What's wrong with this data? (optional)"
                        rows={2}
                        className="field w-full resize-none"
                    />
                    <div className="flex flex-wrap gap-x-5">
                        {QUICK_TAGS.map((tag) => (
                            <button
                                key={tag}
                                type="button"
                                onClick={() => {
                                    playErrorSound();
                                    onMarkInvalid(commentText.trim() ? `${tag}: ${commentText.trim()}` : tag);
                                }}
                                className="link-action"
                            >
                                + {tag}
                            </button>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <button type="button" onClick={handleInvalidSubmit} className="btn-primary">
                            Mark invalid
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setIsCommentMode(false);
                                setCommentText('');
                            }}
                            className="btn-secondary"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {!isCommentMode && (
                <p className="text-[0.9375rem] text-pretty text-gray-600">
                    Keys: Enter, Space or V valid · X invalid · Ctrl+Shift+Enter valid all · E edit · Ctrl+Z undo · ← →
                    move
                </p>
            )}

            {!isCommentMode && nextRow && (
                <p className="truncate text-gray-600">
                    Next up: <span className="font-medium text-ink">{nextRow.value}</span>
                </p>
            )}
        </div>
    );
}
